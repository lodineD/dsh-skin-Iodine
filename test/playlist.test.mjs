// Behavioural test for the four-clip playlist, run against the real
// plugin/client.js inside a fake DOM. The clips are 1.5 s of simulated video,
// so one full Gemini → DeepSeek → Claude → Codex → Gemini cycle takes ~3 s.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { installFakeDom, sleep } from './dom-harness.mjs'

let boots = 0

/** Install a fresh DOM and boot a fresh copy of the skin on top of it. */
async function boot() {
  boots += 1
  const dom = installFakeDom({ duration: 1.5 })
  await import(`../plugin/client.js?boot=${boots}`)
  const entry = dom.window.__ModuleLoader__.entries.at(-1)
  const skin = entry.factory()
  let dispose = null
  skin.apply({ effect(fn) { dispose = fn(); return dispose } })
  await sleep(120)

  const videos = () => dom.document.querySelectorAll('.iodine-video')
  const srcOf = (video) => String(video.dataset.source || '')
    .replace('/iodine-skin/packs/', '')
    .replace('/loop.mp4', '')
    .replace(/\?.*$/, '')
  const activeSrc = () => {
    const video = videos().find((item) => item.classList.contains('is-on'))
    return video ? srcOf(video) : ''
  }

  return { dom, dispose: () => dispose?.(), videos, srcOf, activeSrc }
}

/** Watch playback for `ms`, recording every clip hand-over. */
async function watch(ctx, ms) {
  const transitions = []
  const swaps = []
  const samples = []
  const keyOf = () => {
    const list = ctx.videos()
    const index = list.findIndex((item) => item.classList.contains('is-on'))
    return index < 0 ? '' : `${index}|${ctx.srcOf(list[index])}`
  }
  const first = ctx.activeSrc()
  const firstKey = keyOf()
  let previous = first
  let previousKey = firstKey
  const started = Date.now()
  while (Date.now() - started < ms) {
    await sleep(10)
    const layers = ctx.videos().map((video) => ({
      src: ctx.srcOf(video),
      on: video.classList.contains('is-on'),
      paused: video.paused,
      ready: video.readyState,
    }))
    samples.push({ at: Date.now() - started, layers })
    const currentKey = keyOf()
    const current = ctx.activeSrc()
    if (currentKey && currentKey !== previousKey) {
      swaps.push({ at: Date.now() - started, from: previousKey, to: currentKey, src: current })
      previousKey = currentKey
    }
    if (current && current !== previous) {
      transitions.push({ at: Date.now() - started, from: previous, to: current })
      previous = current
    }
  }
  return { first, firstKey, transitions, swaps, samples }
}

test('the playlist button turns on and cycles all four clips', async (t) => {
  const ctx = await boot()
  t.after(() => ctx.dispose())

  assert.equal(ctx.videos().length, 2, 'two crossfade layers are mounted')

  const button = ctx.dom.document.getElementById('__iodine-skin-btn__')
  assert.ok(button, 'flask button exists')
  button.click()

  const sequence = ctx.dom.document.querySelector('.iodine-sequence')
  assert.ok(sequence, 'playlist button exists in the panel')
  assert.equal(sequence.getAttribute('aria-pressed'), 'false')
  assert.match(sequence.textContent, /连播/, 'button is labelled in the active locale')

  sequence.click()
  assert.equal(sequence.getAttribute('aria-pressed'), 'true', 'pressing the button enables the playlist')

  const { first, transitions, samples } = await watch(ctx, 5200)
  const order = [first, ...transitions.map((item) => item.to)]

  assert.deepEqual(
    order.slice(0, 5),
    ['gemini', 'deepseek', 'claude', 'codex', 'gemini'],
    `clips hand over in order and wrap: ${order.join(' → ')}`,
  )

  // A crossfade needs the outgoing clip alive for the fade window after the swap.
  for (const transition of transitions) {
    const after = samples.filter((sample) => sample.at >= transition.at && sample.at < transition.at + 500)
    const outgoingAlive = after.some((sample) => {
      const layer = sample.layers.find((item) => item.src === transition.from)
      return layer && !layer.paused
    })
    assert.ok(outgoingAlive, `${transition.from} → ${transition.to}: outgoing clip keeps playing through the fade`)
  }

  // Continuity: something is always painting, and it is never an unbuffered clip.
  for (const sample of samples) {
    const playing = sample.layers.filter((layer) => !layer.paused)
    assert.ok(playing.length > 0, 'at least one layer is always playing')
    const active = sample.layers.find((layer) => layer.on)
    assert.ok(active && active.ready >= 2, 'the visible layer is always decoded')
  }

  const status = ctx.dom.document.querySelector('.iodine-status-text')?.textContent ?? ''
  assert.match(status, /连播/, `status line reports the playlist: ${status}`)
})

test('turning the playlist off returns to single-clip looping', async (t) => {
  const ctx = await boot()
  t.after(() => ctx.dispose())

  ctx.dom.document.getElementById('__iodine-skin-btn__').click()
  const sequence = ctx.dom.document.querySelector('.iodine-sequence')

  sequence.click()
  assert.equal(sequence.getAttribute('aria-pressed'), 'true')
  await sleep(400)

  sequence.click()
  assert.equal(sequence.getAttribute('aria-pressed'), 'false', 'the playlist can be switched off')

  const before = ctx.activeSrc()
  const { swaps } = await watch(ctx, 2400)

  assert.ok(before, 'a clip is on screen')
  assert.ok(swaps.length > 0, 'the single clip wraps onto the spare layer')
  assert.deepEqual(
    swaps.filter((item) => item.src !== before),
    [],
    `single-clip mode never advances to another clip (${swaps.map((item) => item.src).join(', ')})`,
  )
})
