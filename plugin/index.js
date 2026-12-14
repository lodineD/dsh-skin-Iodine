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
import { spawn } from 'node:child_process'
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

// Upstream loops are HEVC/H.265. Chromium ships without an HEVC decoder, so the
// browser reports DEMUXER_ERROR_COULD_NOT_OPEN and the skin can only show the
// poster. The Host therefore converts a loop to H.264 once, locally, when
// ffmpeg is available. The converted file stays in the user's own cache and is
// never uploaded or shared.
const H264_NAME = 'loop.h264.mp4'
const FFMPEG_CANDIDATES = Object.freeze([
  process.env.IODINE_FFMPEG,
  'ffmpeg',
  process.env.LOCALAPPDATA
    ? join(process.env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Links', 'ffmpeg.exe')
    : null,
].filter(Boolean))

const ffmpegState = { resolved: undefined, busy: new Map() }

function runFfmpeg(binary, args) {
  return new Promise((resolvePromise, rejectPromise) => {
    let child
    try {
      child = spawn(binary, args, { stdio: 'ignore', windowsHide: true })
    } catch (error) {
      rejectPromise(error)
      return
    }
    child.once('error', rejectPromise)
    child.once('exit', (code) => {
      if (code === 0) resolvePromise()
      else rejectPromise(new Error(`ffmpeg exited with ${code}`))
    })
  })
}

async function findFfmpeg() {
  if (ffmpegState.resolved !== undefined) return ffmpegState.resolved
  for (const candidate of FFMPEG_CANDIDATES) {
    try {
      await runFfmpeg(candidate, ['-version'])
      ffmpegState.resolved = candidate
      return candidate
    } catch { /* try the next candidate */ }
  }
  ffmpegState.resolved = null
  return null
}

/** Convert one cached loop to H.264; resolves to the derived path. */
async function transcodeLoop(source, target) {
  const binary = await findFfmpeg()
  if (!binary) throw new Error('ffmpeg is not available on this machine')
  const temporary = `${target}.part-${process.pid}-${Date.now()}.mp4`
  try {
    await runFfmpeg(binary, [
      '-hide_banner', '-loglevel', 'error', '-y',
      '-i', source,
      '-an',
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-crf', '21',
      '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart',
      temporary,
    ])
    const info = await stat(temporary)
    if (!info.isFile() || info.size === 0) throw new Error('ffmpeg produced an empty file')
    // Decode one frame from the result: a file that cannot be decoded is not
    // worth caching, and the caller must keep the poster fallback instead.
    await runFfmpeg(binary, ['-hide_banner', '-loglevel', 'error', '-i', temporary, '-frames:v', '1', '-f', 'null', '-'])
    await rename(temporary, target)
    return target
  } catch (error) {
    try { await unlink(temporary) } catch { /* already gone */ }
    throw error
  }
}

/**
 * Serve an H.264 derivative when possible: Chromium can always play H.264.
 * Falls back to the original file (and therefore to the poster) when no
 * converter is installed.
 */
async function playableFile(spec) {
  if (spec.fileName !== 'loop.mp4') return spec.target
  const derived = join(dirname(spec.target), H264_NAME)
  try {
    const [targetInfo, sourceInfo] = await Promise.all([stat(derived), stat(spec.target)])
    if (targetInfo.size > 0 && targetInfo.mtimeMs >= sourceInfo.mtimeMs) return derived
  } catch { /* not converted yet */ }

  const key = `${spec.packId}/h264`
  if (!ffmpegState.busy.has(key)) {
    ffmpegState.busy.set(key, transcodeLoop(spec.target, derived).finally(() => ffmpegState.busy.delete(key)))
  }
  try {
    return await ffmpegState.busy.get(key)
  } catch (error) {
    console.error('[iodine-skin] HEVC→H.264 conversion failed; serving the original', spec.packId, String(error))
    return spec.target
  }
}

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
    // A clip URL can change content (HEVC source → local H.264 copy), so media
    // must never be served from a stale browser cache.
    'cache-control': mime.startsWith('video/') ? 'no-store' : 'public, max-age=3600',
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

  // Readiness of the whole library, so the browser can pre-download every clip
  // and only report success once each one has a decodable H.264 copy.
  if (suffix === 'packs/status') {
    const binary = await findFfmpeg()
    const packs = []
    for (const packId of Object.keys(PACKS)) {
      const source = join(CACHE_ROOT, packId, 'loop.mp4')
      const playable = join(CACHE_ROOT, packId, H264_NAME)
      const poster = join(CACHE_ROOT, packId, 'preview.jpg')
      const present = async (file) => {
        try {
          const info = await stat(file)
          return info.isFile() && info.size > 0
        } catch {
          return false
        }
      }
      const [hasSource, ready, hasPoster] = await Promise.all([
        present(source), present(playable), present(poster),
      ])
      packs.push({ id: packId, ready, hasSource, hasPoster })
    }
    const body = Buffer.from(JSON.stringify({
      ffmpeg: binary !== null,
      ready: packs.every((pack) => pack.ready),
      packs,
    }))
    res.writeHead(200, {
      'cache-control': 'no-store',
      'content-type': 'application/json; charset=utf-8',
      'content-length': String(body.byteLength),
      'x-content-type-options': 'nosniff',
    })
    res.end(req.method === 'HEAD' ? undefined : body)
    return
  }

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

  const playable = await playableFile(spec)

  let info
  try {
    info = await stat(playable)
  } catch {
    finish(res, 404)
    return
  }
  if (!info.isFile()) {
    finish(res, 404)
    return
  }

  const extension = extname(playable).toLowerCase()
  const range = parseRange(req.headers?.range, info.size)
  if (range === 'invalid') {
    finish(res, 416, { 'content-range': `bytes */${info.size}`, 'accept-ranges': 'bytes' })
    return
  }

  await streamFile(req, res, playable, spec.mime ?? MIME[extension] ?? 'application/octet-stream', info.size, range)
}

export function apply(ctx) {
  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: ROUTE,
    handler: serveAsset,
  }), 'iodine-skin: on-demand media route')
}
