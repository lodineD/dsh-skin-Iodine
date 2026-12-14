/**
 * Iodine skin — Host half.
 *
 * The published package ships no video files. The four backdrop loops come
 * from the same upstream media packs that polyprism downloads on demand
 * (`wynneceles/ai-boot-animations`, CC BY-NC-ND 4.0). This route fetches a
 * requested clip once into a per-user cache, then serves it with byte ranges,
 * so the package itself never redistributes the videos.
 *
 * Cache: <DSH_HOME>/skins/iodine-skin/packs/<pack>/<file>
 */
import { createReadStream } from 'node:fs'
import { mkdir, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, extname, join, resolve, sep } from 'node:path'

export const name = 'iodine-skin'
export const inject = ['webServer']

const ROUTE = '/iodine-skin'
const UPSTREAM_ROOT = 'https://raw.githubusercontent.com/wynneceles/ai-boot-animations/main'

/** Upstream directory per media pack, mirroring polyprism's catalog. */
const PACKS = Object.freeze({
  gemini: { dir: 'antigravity' },
  deepseek: { dir: 'deepseek' },
  claude: { dir: 'claude' },
  codex: { dir: 'codex' },
})

const FILES = Object.freeze({
  'loop.mp4': { repoPath: (dir) => `${dir}/assets/loop.mp4`, mime: 'video/mp4', kind: 'video' },
  'preview.jpg': { repoPath: (dir) => `${dir}/docs/preview.jpg`, mime: 'image/jpeg', kind: 'image' },
  'LICENSE.md': { repoPath: (dir) => `${dir}/assets/LICENSE.md`, mime: 'text/plain; charset=utf-8', kind: 'text' },
})

export const CACHE_ROOT = resolve(
  process.env.DSH_HOME ?? join(homedir(), '.dsh'),
  'skins',
  'iodine-skin',
  'packs',
)

const MIME = Object.freeze({
  '.mp4': 'video/mp4',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.md': 'text/plain; charset=utf-8',
})

function finish(res, status, headers = {}) {
  res.writeHead(status, {
    'cache-control': 'no-cache',
    'x-content-type-options': 'nosniff',
    ...headers,
  })
  res.end()
}

/**
 * Resolve one whitelisted pack file. Returns `null` for anything else, so the
 * route never maps arbitrary paths or hosts.
 */
export function resolvePackFile(packId, fileName) {
  const pack = PACKS[packId]
  const file = FILES[fileName]
  if (!pack || !file) return null
  const target = join(CACHE_ROOT, packId, fileName)
  if (!target.startsWith(`${CACHE_ROOT}${sep}`)) return null
  return {
    packId,
    fileName,
    target,
    url: `${UPSTREAM_ROOT}/${file.repoPath(pack.dir)}`,
    mime: file.mime,
    kind: file.kind,
  }
}

const inflight = new Map()

async function download(spec) {
  await mkdir(dirname(spec.target), { recursive: true })
  const temporary = `${spec.target}.part-${process.pid}-${Date.now()}`
  try {
    const response = await fetch(spec.url, { signal: AbortSignal.timeout(120_000) })
    if (!response.ok) throw new Error(`upstream responded ${response.status}`)
    const body = Buffer.from(await response.arrayBuffer())
    if (body.byteLength === 0) throw new Error('upstream returned an empty file')
    await writeFile(temporary, body)
    await rename(temporary, spec.target)
  } catch (error) {
    try { await unlink(temporary) } catch { /* already gone */ }
    throw error
  }
}

/** Fetch a pack file once; concurrent callers share the same download. */
async function ensureCached(spec) {
  try {
    const info = await stat(spec.target)
    if (info.isFile() && info.size > 0) return spec
  } catch { /* missing: download below */ }
  const key = `${spec.packId}/${spec.fileName}`
  if (!inflight.has(key)) {
    inflight.set(key, download(spec).finally(() => inflight.delete(key)))
  }
  await inflight.get(key)
  return spec
}

/**
 * Parse one `bytes=` range against a known file size.
 * Returns `null` for no range header, `'invalid'` for an unsatisfiable or
 * multi-range request, otherwise an inclusive `{ start, end }` pair.
 */
function parseRange(header, size) {
  if (typeof header !== 'string' || header === '') return null
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim())
  if (!match) return 'invalid'
  const [, rawStart, rawEnd] = match
  if (rawStart === '' && rawEnd === '') return 'invalid'

  let start
  let end
  if (rawStart === '') {
    const length = Number(rawEnd)
    if (!Number.isFinite(length) || length <= 0) return 'invalid'
    start = Math.max(0, size - length)
    end = size - 1
  } else {
    start = Number(rawStart)
    end = rawEnd === '' ? size - 1 : Number(rawEnd)
  }
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 'invalid'
  if (start > end || start >= size) return 'invalid'
  return { start, end: Math.min(end, size - 1) }
}

/** Stream one file range, resolving once the response has finished. */
function streamFile(req, res, target, mime, size, range) {
  const headers = {
    'cache-control': 'public, max-age=3600',
    'content-type': mime,
    'accept-ranges': 'bytes',
    'x-content-type-options': 'nosniff',
  }

  const start = range === null ? 0 : range.start
  const end = range === null ? size - 1 : range.end
  const length = end - start + 1

  if (range !== null) headers['content-range'] = `bytes ${start}-${end}/${size}`
  headers['content-length'] = String(length)
  res.writeHead(range === null ? 200 : 206, headers)

  if (req.method === 'HEAD') {
    res.end()
    return Promise.resolve()
  }

  return new Promise((resolvePromise, rejectPromise) => {
    const stream = createReadStream(target, { start, end })
    stream.once('error', rejectPromise)
    res.once('close', () => {
      stream.destroy()
      resolvePromise()
    })
    res.once('finish', resolvePromise)
    stream.pipe(res)
  })
}

async function serveAsset(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    finish(res, 405, { allow: 'GET, HEAD' })
    return
  }

  let pathname
  try {
    pathname = decodeURIComponent(new URL(req.url ?? ROUTE, 'http://dsh.local').pathname)
  } catch {
    finish(res, 400)
    return
  }

  const suffix = pathname === ROUTE || pathname === `${ROUTE}/`
    ? ''
    : pathname.slice(`${ROUTE}/`.length)
  const parts = suffix.split('/')
  if (parts.length !== 3 || parts[0] !== 'packs') {
    finish(res, 404)
    return
  }

  const spec = resolvePackFile(parts[1], parts[2])
  if (!spec) {
    finish(res, 404)
    return
  }

  try {
    await ensureCached(spec)
  } catch (error) {
    console.error('[iodine-skin] download failed', spec.url, String(error))
    finish(res, 502, { 'cache-control': 'no-cache' })
    return
  }

  let info
  try {
    info = await stat(spec.target)
  } catch {
    finish(res, 404)
    return
  }
  if (!info.isFile()) {
    finish(res, 404)
    return
  }

  const extension = extname(spec.target).toLowerCase()
  const range = parseRange(req.headers?.range, info.size)
  if (range === 'invalid') {
    finish(res, 416, { 'content-range': `bytes */${info.size}`, 'accept-ranges': 'bytes' })
    return
  }

  await streamFile(req, res, spec.target, spec.mime ?? MIME[extension] ?? 'application/octet-stream', info.size, range)
}

export function apply(ctx) {
  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: ROUTE,
    handler: serveAsset,
  }), 'iodine-skin: on-demand media route')
}
