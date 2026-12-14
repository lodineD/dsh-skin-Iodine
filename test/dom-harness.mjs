// A very small fake DOM, just big enough to boot plugin/client.js in Node.
// It is not a browser: it exists so the playlist state machine can be tested
// without one. Videos are simulated on a 16 ms clock with a fixed duration.

const VOID_TAGS = new Set(['img', 'input', 'br', 'hr', 'meta', 'link', 'source'])

class FakeNode {
  constructor(tag = '#text', text = '') {
    this.tagName = String(tag).toUpperCase()
    this.children = []
    this.parentNode = null
    this.attributes = new Map()
    this.dataset = {}
    this.style = {
      setProperty: (key, value) => { this.style[key] = value },
      removeProperty: (key) => { delete this.style[key] },
    }
    this._classes = new Set()
    this._listeners = new Map()
    this._text = text
    this.ownerDocument = null
    this.src = ''
    this.alt = ''
    this.decoding = ''
    this.title = ''
    this.type = ''
  }

  get classList() {
    const el = this
    return {
      add: (...names) => { for (const name of names) if (name) el._classes.add(name) },
      remove: (...names) => { for (const name of names) el._classes.delete(name) },
      contains: (name) => el._classes.has(name),
      toggle: (name, force) => {
        const want = force === undefined ? !el._classes.has(name) : Boolean(force)
        if (want) el._classes.add(name)
        else el._classes.delete(name)
        return want
      },
    }
  }

  get className() { return [...this._classes].join(' ') }
  set className(value) {
    this._classes = new Set(String(value).split(/\s+/).filter(Boolean))
  }

  get id() { return this.attributes.get('id') ?? '' }
  set id(value) { this.attributes.set('id', String(value)) }

  get textContent() {
    if (this._text) return this._text
    return this.children.map((child) => child.textContent).join('')
  }

  set textContent(value) {
    this.children = []
    this._text = String(value)
  }

  set innerHTML(html) {
    this.children = []
    this._text = ''
    const fragment = parseHTML(String(html), this.ownerDocument)
    for (const child of fragment.children) this.appendChild(child)
  }

  appendChild(node) {
    if (node.parentNode) node.parentNode.children = node.parentNode.children.filter((item) => item !== node)
    node.parentNode = this
    node.ownerDocument = this.ownerDocument ?? node.ownerDocument
    this.children.push(node)
    return node
  }

  append(...nodes) {
    for (const node of nodes) {
      if (typeof node === 'string') this.appendChild(new FakeNode('#text', node))
      else this.appendChild(node)
    }
  }

  replaceChildren(...nodes) {
    for (const child of [...this.children]) this.removeChild(child)
    this.append(...nodes)
  }

  removeChild(node) {
    this.children = this.children.filter((child) => child !== node)
    node.parentNode = null
  }

  insertBefore(node, reference) {
    const index = this.children.indexOf(reference)
    node.parentNode = this
    if (index < 0) this.children.push(node)
    else this.children.splice(index, 0, node)
    return node
  }

  remove() { this.parentNode?.removeChild(this) }

  get firstChild() { return this.children[0] ?? null }

  contains(node) {
    if (node === this) return true
    return this.children.some((child) => child.contains?.(node))
  }

  setAttribute(name, value) {
    this.attributes.set(name, String(value))
    if (name === 'class') this.className = value
    if (name === 'id') this.id = value
  }

  getAttribute(name) { return this.attributes.has(name) ? this.attributes.get(name) : null }
  hasAttribute(name) { return this.attributes.has(name) }
  removeAttribute(name) { this.attributes.delete(name) }
  focus() {}
  blur() {}

  getBoundingClientRect() {
    return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0 }
  }

  get offsetWidth() { return 284 }
  get offsetHeight() { return 400 }

  addEventListener(type, listener, options) {
    if (!this._listeners.has(type)) this._listeners.set(type, new Set())
    this._listeners.get(type).add(listener)
    if (options?.once) {
      const once = (event) => { this.removeEventListener(type, once); listener(event) }
      this._listeners.get(type).delete(listener)
      this._listeners.get(type).add(once)
    }
  }

  removeEventListener(type, listener) {
    this._listeners.get(type)?.delete(listener)
  }

  dispatchEvent(event) {
    const listeners = [...(this._listeners.get(event.type) ?? [])]
    for (const listener of listeners) listener(event)
    return true
  }

  click() { this.dispatchEvent({ type: 'click', target: this }) }

  querySelectorAll(selector) {
    const matches = []
    const selectors = selector.split(',').map((part) => part.trim()).filter(Boolean)
    const walk = (node) => {
      for (const child of node.children) {
        if (selectors.some((part) => matchesSelector(child, part))) matches.push(child)
        walk(child)
      }
    }
    walk(this)
    return matches
  }

  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null }
}

class HTMLButtonElement extends FakeNode {
  constructor() { super('button') }
}

class HTMLVideoElement extends FakeNode {
  constructor() {
    super('video')
    this.muted = false
    this.defaultMuted = false
    this.volume = 1
    this.loop = false
    this.autoplay = false
    this.preload = ''
    this.playsInline = false
    this.disablePictureInPicture = false
    this.readyState = 0
    this.duration = NaN
    this.currentTime = 0
    this.playbackRate = 1
    this.videoWidth = 0
    this.videoHeight = 0
    this.paused = true
    this.seeking = false
    this.error = null
    this._src = ''
  }

  get src() { return this._src }

  set src(value) {
    this._src = String(value)
    this.readyState = 0
    this.currentTime = 0
    this.duration = NaN
    this.paused = true
    this.videoWidth = 0
    this.videoHeight = 0
    this.error = null
    const token = ++this._loadToken || (this._loadToken = 1)
    setTimeout(() => {
      if (token !== this._loadToken) return
      this.readyState = 4
      this.duration = this._duration ?? 1.5
      this.videoWidth = 1920
      this.videoHeight = 1080
      this.dispatchEvent({ type: 'canplay', target: this })
      if (this._playWhenReady) {
        this._playWhenReady = false
        this.play()
      }
    }, 20)
  }

  load() {
    const value = this._src
    this._src = ''
    this.src = value
  }

  play() {
    if (this.readyState < 2) {
      this._playWhenReady = true
      return Promise.resolve()
    }
    this.paused = false
    clock.watch(this)
    return Promise.resolve()
  }

  pause() {
    this.paused = true
    clock.unwatch(this)
  }
}

function matchesSelector(node, selector) {
  const attributeMatch = /^([a-zA-Z0-9]*)\[([a-zA-Z0-9-]+)="([^"]*)"\]$/.exec(selector.trim())
  if (attributeMatch) {
    const [, tag, name, value] = attributeMatch
    if (tag && node.tagName !== tag.toUpperCase()) return false
    return node.getAttribute(name) === value
  }
  if (selector.startsWith('#')) return node.id === selector.slice(1)
  if (selector.startsWith('.')) return node.classList.contains(selector.slice(1))
  return node.tagName === selector.toUpperCase()
}

/** Minimal tag-stack parser: enough for the panel template in client.js. */
function parseHTML(html, doc) {
  const root = new FakeNode('#fragment')
  const stack = [root]
  const pattern = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>/g
  let cursor = 0
  let match
  while ((match = pattern.exec(html)) !== null) {
    const [full, closing, tag, rawAttributes, selfClosing] = match
    if (full.startsWith('<!--')) continue
    if (cursor < match.index) {
      const text = html.slice(cursor, match.index)
      if (text.trim()) stack.at(-1).appendChild(new FakeNode('#text', text))
    }
    cursor = match.index + full.length
    const parent = stack.at(-1)
    if (closing) {
      if (stack.length > 1) stack.pop()
      continue
    }
    const element = doc.createElement(tag)
    const attributePattern = /([a-zA-Z0-9:_-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g
    let attribute
    while ((attribute = attributePattern.exec(rawAttributes ?? '')) !== null) {
      const [, name, doubleQuoted, singleQuoted, bare] = attribute
      element.setAttribute(name, doubleQuoted ?? singleQuoted ?? bare ?? '')
    }
    parent.appendChild(element)
    if (!selfClosing && !VOID_TAGS.has(tag.toLowerCase())) stack.push(element)
  }
  if (cursor < html.length) {
    const text = html.slice(cursor)
    if (text.trim()) root.appendChild(new FakeNode('#text', text))
  }
  return root
}

/** Fake media clock: advances every playing video in 16 ms steps. */
const clock = {
  playing: new Set(),
  last: 0,
  timer: null,
  watch(video) {
    this.playing.add(video)
    this.start()
  },
  unwatch(video) { this.playing.delete(video) },
  start() {
    if (this.timer) return
    this.last = Date.now()
    this.timer = setInterval(() => {
      const now = Date.now()
      const delta = (now - this.last) / 1000
      this.last = now
      for (const video of [...this.playing]) {
        if (video.paused) { this.playing.delete(video); continue }
        if (video.readyState < 2) continue
        const next = video.currentTime + delta
        if (Number.isFinite(video.duration) && next >= video.duration) {
          video.currentTime = video.duration
          video.paused = true
          this.playing.delete(video)
          video.dispatchEvent({ type: 'ended', target: video })
        } else {
          video.currentTime = next
        }
      }
    }, 16)
    this.timer.unref?.()
  },
  stop() {
    clearInterval(this.timer)
    this.timer = null
    this.playing.clear()
  },
}

function createDocument() {
  const registry = new Map()
  const documentElement = new FakeNode('html')
  const body = new FakeNode('body')
  const head = new FakeNode('head')
  documentElement.appendChild(head)
  documentElement.appendChild(body)

  const doc = {
    documentElement,
    head,
    body,
    hidden: false,
    visibilityState: 'visible',
    _listeners: new Map(),
    createElement(tag) {
      const name = String(tag).toLowerCase()
      let element
      if (name === 'button') element = new HTMLButtonElement()
      else if (name === 'video') element = new HTMLVideoElement()
      else element = new FakeNode(name)
      element.ownerDocument = doc
      return element
    },
    createTextNode(text) { return new FakeNode('#text', String(text)) },
    getElementById(id) { return findById(documentElement, id) },
    querySelectorAll(selector) { return documentElement.querySelectorAll(selector) },
    querySelector(selector) { return documentElement.querySelector(selector) },
    addEventListener(type, listener) {
      if (!doc._listeners.has(type)) doc._listeners.set(type, new Set())
      doc._listeners.get(type).add(listener)
    },
    removeEventListener(type, listener) { doc._listeners.get(type)?.delete(listener) },
    dispatchEvent(event) {
      for (const listener of [...(doc._listeners.get(event.type) ?? [])]) listener(event)
      return true
    },
  }

  function findById(node, id) {
    if (node.id === id) return node
    for (const child of node.children) {
      const found = findById(child, id)
      if (found) return found
    }
    return null
  }

  return doc
}

export function installFakeDom({ duration = 1.5 } = {}) {
  const document = createDocument()
  const animations = new Set()

  class MutationObserver {
    constructor(callback) { this.callback = callback }
    observe() {}
    disconnect() {}
  }

  const window = {
    document,
    innerWidth: 1280,
    innerHeight: 800,
    navigator: { language: 'zh-CN' },
    location: { href: 'http://localhost/' },
    setTimeout: (...args) => setTimeout(...args),
    clearTimeout: (...args) => clearTimeout(...args),
    setInterval: (...args) => setInterval(...args),
    clearInterval: (...args) => clearInterval(...args),
    requestAnimationFrame: (callback) => {
      const id = setTimeout(() => { animations.delete(id); callback(Date.now()) }, 16)
      animations.add(id)
      return id
    },
    cancelAnimationFrame: (id) => { clearTimeout(id); animations.delete(id) },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    addEventListener() {},
    removeEventListener() {},
    localStorage: {
      store: new Map(),
      getItem(key) { return this.store.has(key) ? this.store.get(key) : null },
      setItem(key, value) { this.store.set(key, String(value)) },
      removeItem(key) { this.store.delete(key) },
    },
  }

  const globalScope = {
    document,
    navigator: window.navigator,
    localStorage: window.localStorage,
    matchMedia: window.matchMedia,
    MutationObserver,
    HTMLElement: FakeNode,
    HTMLButtonElement,
    HTMLDivElement: FakeNode,
    getComputedStyle: (element) => ({ opacity: element.classList.contains('is-on') ? '1' : '0' }),
    requestAnimationFrame: window.requestAnimationFrame,
    cancelAnimationFrame: window.cancelAnimationFrame,
  }

  const previous = {}
  for (const [key, value] of Object.entries(globalScope)) {
    previous[key] = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true })
  }
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
  Object.defineProperty(globalThis, 'window', { value: window, configurable: true, writable: true })
  globalThis.window.__ModuleLoader__ = {
    entries: [],
    load(entry) { this.entries.push(entry) },
  }

  // Fake videos use a fixed simulated length.
  HTMLVideoElement.prototype._duration = duration

  const restore = () => {
    clock.stop()
    for (const id of animations) clearTimeout(id)
    for (const [key, descriptor] of Object.entries(previous)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else delete globalThis[key]
    }
    if (previousWindow) Object.defineProperty(globalThis, 'window', previousWindow)
    else delete globalThis.window
  }

  return { window, document, restore, clock }
}

export const sleep = (ms) => new Promise((resolve) => { const t = setTimeout(resolve, ms); t.unref?.() })
