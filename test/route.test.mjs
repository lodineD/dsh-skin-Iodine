import assert from 'node:assert/strict'
import { join } from 'node:path'
import { test } from 'node:test'
import { Writable } from 'node:stream'
import { apply, resolvePackFile, CACHE_ROOT } from '../plugin/index.js'

/** Capture the route handler that apply() registers on the Host web server. */
function routeHandler() {
  let handler = null
  const ctx = {
    effect(callback) {
      const dispose = callback()
      return () => { if (typeof dispose === 'function') dispose() }
    },
    webServer: {
      register(route) {
        handler = route.handler
        return () => { handler = null }
      },
    },
  }
  apply(ctx)
  assert.equal(typeof handler, 'function', 'apply() registers one route handler')
  return handler
}

class MockResponse extends Writable {
  constructor() {
    super()
    this.status = 0
    this.headers = {}
    this.chunks = []
  }

  writeHead(status, headers) {
    this.status = status
    this.headers = headers ?? {}
    return this
  }

  _write(chunk, _encoding, callback) {
    this.chunks.push(Buffer.from(chunk))
    callback()
  }
}

function request(handler, { method = 'GET', url, headers = {} } = {}) {
  const req = { method, url, headers }
  const res = new MockResponse()
  return Promise.resolve(handler(req, res)).then(() => res)
}

test('whitelists the four packs and their upstream files', () => {
  const gemini = resolvePackFile('gemini', 'loop.mp4')
  assert.ok(gemini)
  assert.equal(
    gemini.url,
    'https://raw.githubusercontent.com/wynneceles/ai-boot-animations/main/antigravity/assets/loop.mp4',
  )
  assert.equal(gemini.target, join(CACHE_ROOT, 'gemini', 'loop.mp4'))
  assert.equal(gemini.mime, 'video/mp4')

  assert.equal(
    resolvePackFile('deepseek', 'preview.jpg').url,
    'https://raw.githubusercontent.com/wynneceles/ai-boot-animations/main/deepseek/docs/preview.jpg',
  )
  assert.equal(
    resolvePackFile('claude', 'LICENSE.md').url,
    'https://raw.githubusercontent.com/wynneceles/ai-boot-animations/main/claude/assets/LICENSE.md',
  )
  assert.equal(resolvePackFile('codex', 'loop.mp4').target, join(CACHE_ROOT, 'codex', 'loop.mp4'))
})

test('rejects unknown packs, unknown files and path traversal', () => {
  assert.equal(resolvePackFile('unknown', 'loop.mp4'), null)
  assert.equal(resolvePackFile('gemini', 'thumb.jpg'), null)
  assert.equal(resolvePackFile('gemini', '../loop.mp4'), null)
  assert.equal(resolvePackFile('../gemini', 'loop.mp4'), null)
  assert.equal(resolvePackFile('gemini', '../../package.json'), null)
})

test('answers validation failures without touching the network', async () => {
  const handler = routeHandler()

  const unknownPack = await request(handler, { url: '/iodine-skin/packs/nope/loop.mp4' })
  assert.equal(unknownPack.status, 404)

  const wrongFile = await request(handler, { url: '/iodine-skin/packs/gemini/thumb.jpg' })
  assert.equal(wrongFile.status, 404)

  const retiredPath = await request(handler, { url: '/iodine-skin/media/packs/gemini/loop.mp4' })
  assert.equal(retiredPath.status, 404)

  const root = await request(handler, { url: '/iodine-skin/' })
  assert.equal(root.status, 404)

  const post = await request(handler, { method: 'POST', url: '/iodine-skin/packs/gemini/loop.mp4' })
  assert.equal(post.status, 405)
  assert.equal(post.headers.allow, 'GET, HEAD')

  const malformed = await request(handler, { url: '/iodine-skin/%E0%A4%A' })
  assert.equal(malformed.status, 400)
})
