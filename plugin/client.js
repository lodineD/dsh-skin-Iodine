// Iodine skin — browser half.
//
// Plays one of four bundled backdrop videos (the Gemini / DeepSeek / Claude /
// Codex media-pack loops) behind glass surfaces,
// with a two-layer crossfade so the loop and video switches never flash. An
// optional playlist mode hands each clip over to the next one, so all four can
// run as a single cycle. The
// video keeps its natural colours; only the interface glass is tinted with the
// Ink / Youlin / Caomo / Frost palettes.
window.__ModuleLoader__.load({
  id: 'iodine-skin',
  factory() {
    'use strict'

    const IDS = Object.freeze({
      scene: '__iodine-skin-scene__',
      video: '__iodine-skin-video__',
      glass: '__iodine-skin-glass__',
      uiStyle: '__iodine-skin-ui-style__',
      button: '__iodine-skin-btn__',
      panel: '__iodine-skin-panel__',
      prep: '__iodine-skin-prep__',
    })

    const STORAGE_KEY = 'iodine-skin:settings:v7'
    const FADE_SECONDS = 0.8
    // Playlist mode starts buffering the next clip this long before the current
    // one ends, so the hand-over never waits on the network mid-fade.
    const PREROLL_SECONDS = 3

    // No video ships with the package: each file is downloaded on first use by
    // the Host route into <DSH_HOME>/skins/iodine-skin/packs/<id>/.
    const VIDEOS = Object.freeze([
      {
        id: 'gemini',
        label: { zh: 'Gemini 双剑', en: 'Gemini' },
        src: '/iodine-skin/packs/gemini/loop.mp4?fmt=h264',
        poster: '/iodine-skin/packs/gemini/preview.jpg',
      },
      {
        id: 'deepseek',
        label: { zh: 'DeepSeek 弓手', en: 'DeepSeek' },
        src: '/iodine-skin/packs/deepseek/loop.mp4?fmt=h264',
        poster: '/iodine-skin/packs/deepseek/preview.jpg',
      },
      {
        id: 'claude',
        label: { zh: 'Claude 月下', en: 'Claude' },
        src: '/iodine-skin/packs/claude/loop.mp4?fmt=h264',
        poster: '/iodine-skin/packs/claude/preview.jpg',
      },
      {
        id: 'codex',
        label: { zh: 'Codex 塔罗', en: 'Codex' },
        src: '/iodine-skin/packs/codex/loop.mp4?fmt=h264',
        poster: '/iodine-skin/packs/codex/preview.jpg',
      },
    ])

    const DEFAULTS = Object.freeze({
      enabled: true,
      video: 'gemini',
      sequence: false,
      scheme: 'ink',
      glass: 56,
      brightness: 112,
      blur: 0,
    })

    const SCHEMES = Object.freeze(['ink', 'youlin', 'caomo', 'frost'])

    // Palette values adapted from polyprism's semantic themes (MIT).
    const PALETTES = Object.freeze({
      ink: {
        label: 'Ink',
        swatch: ['#070711', '#15142C', '#9D7BFF'],
        accent: { light: '#5B21B6', dark: '#9D7BFF' },
        dark: { base: '#12102a', panel: '#1a1738', elevated: '#221e46', overlay: '#2b2658', sidebar: '#100e26', border: '#51488C' },
        light: { base: '#f4f2fb', panel: '#f8f6ff', elevated: '#fdfbff', overlay: '#fbf9ff', sidebar: '#f1eef9', border: '#B9B2DC' },
      },
      youlin: {
        label: 'Youlin',
        swatch: ['#080E0C', '#14211C', '#34D399'],
        accent: { light: '#2D6A4F', dark: '#34D399' },
        dark: { base: '#0d1c17', panel: '#122620', elevated: '#18322a', overlay: '#1e3d33', sidebar: '#0b1814', border: '#2C5548' },
        light: { base: '#eef4f0', panel: '#f4f9f6', elevated: '#fbfdfc', overlay: '#f9fcfa', sidebar: '#eaf2ed', border: '#B9CFC4' },
      },
      caomo: {
        label: 'Caomo',
        swatch: ['#F3F4EE', '#EAECE4', '#2D6A4F'],
        accent: { light: '#2D6A4F', dark: '#7ED0A6' },
        dark: { base: '#151c16', panel: '#1b241d', elevated: '#222d24', overlay: '#2a382c', sidebar: '#121914', border: '#4f6352' },
        light: { base: '#f3f4ee', panel: '#eaebe4', elevated: '#fafbf7', overlay: '#f9faf5', sidebar: '#eef0e8', border: '#C3CCB9' },
      },
      frost: {
        label: 'Frost',
        swatch: ['#F2F1FA', '#FFFFFF', '#6D28D9'],
        accent: { light: '#6D28D9', dark: '#A78BFA' },
        dark: { base: '#171334', panel: '#1d1840', elevated: '#251f4e', overlay: '#2d2660', sidebar: '#14102d', border: '#5d5297' },
        light: { base: '#f2f1fa', panel: '#f8f7fd', elevated: '#ffffff', overlay: '#fbfaff', sidebar: '#efedf8', border: '#CAC5E6' },
      },
    })

    const COPY = Object.freeze({
      zh: {
        button: '皮肤设置',
        close: '关闭',
        video: '背景视频',
        scheme: '界面配色',
        schemeNames: { ink: 'Ink 玄紫', youlin: 'Youlin 幽林', caomo: 'Caomo 草墨', frost: 'Frost 冰霜' },
        videoNames: { gemini: 'Gemini 双剑', deepseek: 'DeepSeek 弓手', claude: 'Claude 月下', codex: 'Codex 塔罗' },
        glass: '毛玻璃强度',
        brightness: '亮度',
        blur: '柔焦',
        enable: '启用皮肤',
        sequence: '四段连播',
        on: '开',
        off: '关',
        reset: '恢复默认',
        resetNote: '默认：Gemini / Ink / 毛玻璃 56 / 亮度 112 / 柔焦 0 / 连播关',
        note: '视频保持原色；切换视频与循环都用双层交叉淡化，不闪黑。连播时四段按 Gemini → DeepSeek → Claude → Codex 顺序接力，每段结束前 0.8 秒淡化到下一段，再次回到第一段，画面不会突然跳切。首次选择某段视频会自动从上游下载到本地缓存，之后离线复用。调节即时生效并自动保存，页面隐藏时暂停。',
        statusSequence: '连播 {n}/{total}',
        prepProgress: '正在准备视频',
        prepReady: '安装完成 · 4 段视频已就绪',
        prepFailed: '部分视频准备失败',
        prepNoFfmpeg: '未找到 ffmpeg，无法转码视频',
        statusLoading: '画面载入中…',
        statusRunning: '背景运行中',
        statusPaused: '已暂停（页面隐藏或系统减少动态）',
        statusOff: '皮肤已关闭',
        statusError: '视频加载失败，已换成海报帧',
      },
      en: {
        button: 'Skin settings',
        close: 'Close',
        video: 'Backdrop video',
        scheme: 'Interface palette',
        schemeNames: { ink: 'Ink', youlin: 'Youlin', caomo: 'Caomo', frost: 'Frost' },
        videoNames: { gemini: 'Gemini', deepseek: 'DeepSeek', claude: 'Claude', codex: 'Codex' },
        glass: 'Glass strength',
        brightness: 'Brightness',
        blur: 'Soft focus',
        enable: 'Enable skin',
        sequence: 'Play all four',
        on: 'on',
        off: 'off',
        reset: 'Reset to defaults',
        resetNote: 'Defaults: Gemini / Ink / glass 56 / brightness 112 / focus 0 / playlist off',
        note: 'Videos keep their natural colours; switching and looping crossfade between two layers, so nothing flashes black. In playlist mode the four clips hand over in order — Gemini → DeepSeek → Claude → Codex, then back to Gemini — each boundary a 0.8 s crossfade, so no cut is ever abrupt. The first selection of a clip is downloaded once from upstream into the local cache; later launches work offline. Changes save automatically and pause while the page is hidden.',
        statusSequence: 'playlist {n}/{total}',
        prepProgress: 'Preparing video',
        prepReady: 'Ready · 4 clips available',
        prepFailed: 'Some videos failed to prepare',
        prepNoFfmpeg: 'ffmpeg not found; cannot convert videos',
        statusLoading: 'Scene loading…',
        statusRunning: 'Backdrop running',
        statusPaused: 'Paused (hidden page or reduced motion)',
        statusOff: 'Skin off',
        statusError: 'Video failed; poster frame in use',
      },
    })

    const FLASK_ICON = `
<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
  <path d="M6.2 2h3.6M7 2v3.3L3.6 11.4A1.6 1.6 0 0 0 5 13.8h6a1.6 1.6 0 0 0 1.4-2.4L9 5.3V2" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M5.2 9.7h5.6" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" opacity=".55"/>
  <circle cx="1.9" cy="5.2" r=".8" fill="currentColor" opacity=".6"/>
  <circle cx="13.7" cy="3.6" r=".9" fill="currentColor" opacity=".45"/>
</svg>`

    function clamp(value, min, max, fallback) {
      const number = Number(value)
      return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback
    }

    function normalize(raw) {
      const source = raw && typeof raw === 'object' ? raw : {}
      return {
        enabled: source.enabled !== false,
        video: VIDEOS.some((item) => item.id === source.video) ? source.video : DEFAULTS.video,
        sequence: source.sequence === true,
        scheme: SCHEMES.includes(source.scheme) ? source.scheme : DEFAULTS.scheme,
        glass: clamp(source.glass, 0, 100, DEFAULTS.glass),
        brightness: clamp(source.brightness, 50, 150, DEFAULTS.brightness),
        blur: clamp(source.blur, 0, 16, DEFAULTS.blur),
      }
    }

    function selectCopy(locale) {
      const requested = locale || document.documentElement.lang || navigator.language || 'en'
      return String(requested).toLowerCase().startsWith('zh') ? COPY.zh : COPY.en
    }

    function prefersReducedMotion() {
      try {
        return typeof window.matchMedia === 'function'
          && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      } catch {
        return false
      }
    }

    function rgb(hex) {
      const value = String(hex).replace('#', '')
      const full = value.length === 3 ? value.split('').map((part) => part + part).join('') : value
      return [
        parseInt(full.slice(0, 2), 16),
        parseInt(full.slice(2, 4), 16),
        parseInt(full.slice(4, 6), 16),
      ]
    }

    function rgba(hex, alpha) {
      const [r, g, b] = rgb(hex)
      return `rgba(${r}, ${g}, ${b}, ${Number(alpha.toFixed(2))})`
    }

    function glassCss(scheme, glass) {
      const palette = PALETTES[scheme] ?? PALETTES.ink
      const light = palette.light
      const dark = palette.dark
      const g = glass / 100
      return `
/* Iodine Skin: one translucent shell; nested fills must not compound.
   The video stays untinted; only these surfaces carry the palette. */
html { background: transparent !important; }
body {
  background: transparent !important;
  --dsw-alias-bg-base: ${rgba(light.base, g)} !important;
  --dsw-alias-bg-layer-1: ${rgba(light.panel, g)} !important;
  --dsw-alias-bg-layer-2: ${rgba(light.elevated, g)} !important;
  --dsw-alias-bg-layer-3: ${rgba(light.elevated, g)} !important;
  --dsw-alias-bg-module-platform: ${rgba(light.panel, Math.min(1, g + 0.02))} !important;
  --dsw-alias-bg-multi-select: ${rgba(light.panel, Math.min(1, g + 0.02))} !important;
  --dsw-alias-bg-overlay: ${rgba(light.overlay, 0.97)} !important;
  --dsw-specific-sidebar-fill: ${rgba(light.sidebar, Math.max(0, g - 0.04))} !important;
  --dsw-specific-selector: ${rgba(light.panel, Math.min(1, g + 0.02))} !important;
  --dsw-alias-brand-primary: ${palette.accent.light} !important;
  --dsw-alias-link: ${palette.accent.light} !important;
  --dsw-focus-ring-color: ${palette.accent.light} !important;
  --dsw-alias-border-selected: ${palette.accent.light} !important;
  --dsw-alias-border-l1: ${rgba(light.border, 0.42)} !important;
  --dsw-alias-border-l2: ${rgba(light.border, 0.56)} !important;
  --dsw-alias-border-l3: ${rgba(light.border, 0.7)} !important;
  --dsw-alias-border-l4: ${rgba(light.border, 0.88)} !important;
}
body[data-ds-dark-theme],
html[data-ds-dark-theme] body {
  --dsw-alias-bg-base: ${rgba(dark.base, g)} !important;
  --dsw-alias-bg-layer-1: ${rgba(dark.panel, g)} !important;
  --dsw-alias-bg-layer-2: ${rgba(dark.elevated, g)} !important;
  --dsw-alias-bg-layer-3: ${rgba(dark.elevated, g)} !important;
  --dsw-alias-bg-module-platform: ${rgba(dark.panel, Math.min(1, g + 0.02))} !important;
  --dsw-alias-bg-multi-select: ${rgba(dark.panel, Math.min(1, g + 0.02))} !important;
  --dsw-alias-bg-overlay: ${rgba(dark.overlay, 0.97)} !important;
  --dsw-specific-sidebar-fill: ${rgba(dark.sidebar, Math.max(0, g - 0.04))} !important;
  --dsw-specific-selector: ${rgba(dark.panel, Math.min(1, g + 0.02))} !important;
  --dsw-alias-brand-primary: ${palette.accent.dark} !important;
  --dsw-alias-link: ${palette.accent.dark} !important;
  --dsw-focus-ring-color: ${palette.accent.dark} !important;
  --dsw-alias-border-selected: ${palette.accent.dark} !important;
  --dsw-alias-border-l1: ${rgba(dark.border, 0.4)} !important;
  --dsw-alias-border-l2: ${rgba(dark.border, 0.58)} !important;
  --dsw-alias-border-l3: ${rgba(dark.border, 0.72)} !important;
  --dsw-alias-border-l4: ${rgba(dark.border, 0.9)} !important;
}
/* Community desktop wrapper. */
body:is([data-dsh-desktop-mode="advanced"], [data-dsh-desktop-mode="extended"]) .dshDesktopFrame {
  background: var(--dsw-alias-bg-base) !important;
}
body:is([data-dsh-desktop-mode="advanced"], [data-dsh-desktop-mode="extended"]) .dshDesktopSidebarSurface {
  --dsw-specific-sidebar-fill: transparent !important;
}
body:is([data-dsh-desktop-mode="advanced"], [data-dsh-desktop-mode="extended"]) :is(
  .dshDesktopSidebarSurface,
  .dshDesktopConversationSurface,
  .dshDesktopDetailsSurface,
  .dshDesktopMacCaptionRow,
  .dshDesktopWindowsCaptionRow,
  .dshDesktopConversationSurface > *,
  .dshDesktopConversationSurface [data-phase="hero"],
  .dshDesktopConversationSurface [data-phase="active"],
  .dshDesktopConversationSurface [data-phase="settling"],
  .dshDesktopDetailsSurface > *
) { background: transparent !important; }
/* Official Harness Desktop AppFrame. */
html:is([data-platform="darwin"], [data-windows-titlebar]) body #root div:has(> [data-shell-overlay]) {
  background: var(--dsw-alias-bg-base) !important;
}
html:is([data-platform="darwin"], [data-windows-titlebar]) body #root div:has(> [data-shell-overlay]) > :first-child [data-slot="sidebar"] {
  --dsw-specific-sidebar-fill: transparent !important;
}
html:is([data-platform="darwin"], [data-windows-titlebar]) body #root div:has(> [data-shell-overlay]) > :is(:first-child, :nth-child(2), [data-rightbar-col], [data-shell-bottom]),
html:is([data-platform="darwin"], [data-windows-titlebar]) body #root div:has(> [data-shell-overlay]) > :nth-child(2) [data-phase],
html:is([data-platform="darwin"], [data-windows-titlebar]) body #root [data-rightbar-col] [data-dockkit-host="dock"] > [data-dockkit-content] {
  background: transparent !important;
}
html[data-windows-titlebar] body #root div:has(> [data-shell-overlay])::before {
  background: transparent !important;
}
body [data-slot="main.conversation"] {
  --dsw-specific-input-major: var(--dsw-alias-bg-layer-1) !important;
  --dsw-specific-bubble: var(--dsw-alias-bg-layer-2) !important;
  --dsw-alias-markdown-code-block: var(--dsw-alias-bg-layer-1) !important;
  --dsw-alias-markdown-code-block-banner: var(--dsw-alias-bg-layer-2) !important;
}
body :is([data-shortcut-modal="settings"], [role="dialog"], [role="alertdialog"]):not(#${IDS.panel}) {
  background: ${rgba(light.overlay, 0.97)} !important;
}
body[data-ds-dark-theme] :is([data-shortcut-modal="settings"], [role="dialog"], [role="alertdialog"]):not(#${IDS.panel}),
html[data-ds-dark-theme] body :is([data-shortcut-modal="settings"], [role="dialog"], [role="alertdialog"]):not(#${IDS.panel}) {
  background: ${rgba(dark.overlay, 0.97)} !important;
}`;
    }

    function sceneCss() {
      return `
#${IDS.scene} {
  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
  contain: strict;
  background: radial-gradient(120% 90% at 60% -10%, #1a1d22 0%, #0d0f13 52%, #06070a 100%);
}
#${IDS.scene} .iodine-layers {
  position: absolute;
  inset: 0;
  opacity: 1;
  transition: opacity .5s ease;
  will-change: transform, filter;
}
#${IDS.scene} .iodine-video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 42%;
  opacity: 0;
  transition: opacity 800ms ease;
  will-change: opacity, filter;
}
#${IDS.scene} .iodine-video.is-on { opacity: 1; }
#${IDS.scene} .iodine-still {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 42%;
  opacity: 0;
  transition: opacity 1.1s ease;
}
#${IDS.scene}.is-fallback .iodine-still { opacity: .92; }
#${IDS.scene}.is-fallback .iodine-video { opacity: 0 !important; }
#${IDS.scene} .iodine-scrim {
  position: absolute;
  inset: 0;
  opacity: calc(1.5 - .5 * var(--iodine-brightness, 1.12));
  background: linear-gradient(180deg, rgba(8, 10, 12, .10) 0%, rgba(6, 8, 10, .2) 46%, rgba(4, 6, 8, .38) 100%);
}
#${IDS.scene} .iodine-grain {
  position: absolute;
  inset: 0;
  opacity: .025;
  mix-blend-mode: soft-light;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='.6'/%3E%3C/svg%3E");
  background-size: 160px 160px;
}
#${IDS.scene} .iodine-vignette {
  position: absolute;
  inset: 0;
  opacity: calc(1.4 - .5 * var(--iodine-brightness, 1.12));
  background: radial-gradient(120% 90% at 50% 40%, transparent 52%, rgba(4, 6, 8, .32) 100%);
}
body[data-ds-dark-theme] #${IDS.scene},
html[data-ds-dark-theme] body #${IDS.scene} {
  background: radial-gradient(120% 90% at 60% -10%, #171a20 0%, #0b0d11 52%, #05060a 100%);
}
body[data-ds-dark-theme] #${IDS.scene} .iodine-scrim,
html[data-ds-dark-theme] body #${IDS.scene} .iodine-scrim {
  background: linear-gradient(180deg, rgba(8, 10, 12, .14) 0%, rgba(6, 8, 10, .26) 46%, rgba(4, 6, 8, .44) 100%);
}`;
    }

    function uiCss() {
      return `
#${IDS.button} {
  position: fixed; z-index: 6000; width: 30px; height: 30px;
  display: flex; align-items: center; justify-content: center;
  border-radius: 9px; border: 1px solid var(--iodine-accent-line, rgba(185, 140, 255, .26));
  background: rgba(14, 15, 18, .8); backdrop-filter: blur(14px) saturate(130%);
  color: var(--iodine-accent, #b98cff); cursor: pointer; padding: 0;
  transition: color .18s ease, border-color .18s ease, background .18s ease, box-shadow .18s ease, transform .1s ease;
}
#${IDS.button}:hover { color: #fff; border-color: var(--iodine-accent, #c9a6ff); background: rgba(22, 23, 28, .92); }
#${IDS.button}.active { color: #fff; border-color: var(--iodine-accent, #c9a6ff); background: rgba(26, 27, 32, .94); box-shadow: 0 0 16px var(--iodine-accent-soft, rgba(185, 140, 255, .32)); }
#${IDS.button}:active { transform: scale(.94); }
#${IDS.button}:focus-visible, #${IDS.panel} button:focus-visible, #${IDS.panel} input:focus-visible { outline: 2px solid var(--iodine-accent, #c9a6ff); outline-offset: 2px; }
#${IDS.panel} {
  position: fixed; z-index: 6001; width: 284px; max-height: calc(100vh - 24px);
  padding: 16px; border-radius: 16px; border: 1px solid var(--iodine-accent-line, rgba(185, 140, 255, .2));
  background: rgba(12, 13, 16, .9); backdrop-filter: blur(22px) saturate(140%);
  box-shadow: 0 22px 60px rgba(0, 0, 0, .5), inset 0 1px 0 rgba(255, 255, 255, .08);
  color: #eef1f0; font-family: -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif;
  display: none; overflow: auto; overscroll-behavior: contain;
}
#${IDS.panel}::before {
  content: ''; position: absolute; inset: 0 0 auto; height: 1px;
  background: linear-gradient(90deg, transparent, var(--iodine-accent, rgba(200, 200, 200, .65)), transparent);
}
#${IDS.panel}.open { display: block; }
#${IDS.panel} .iodine-title { display: flex; align-items: center; justify-content: space-between; font-size: 11px; letter-spacing: .16em; text-transform: uppercase; color: rgba(238, 241, 240, .62); margin-bottom: 14px; }
#${IDS.panel} .iodine-brand { display: inline-flex; align-items: center; gap: 7px; }
#${IDS.panel} .iodine-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--iodine-accent, #b98cff); box-shadow: 0 0 10px var(--iodine-accent-soft, rgba(185, 140, 255, .9)); }
#${IDS.panel} .iodine-mark, #${IDS.panel} .iodine-value { color: var(--iodine-accent, #c9a6ff); }
#${IDS.panel} .iodine-close { background: none; border: 0; color: rgba(238, 241, 240, .55); font-size: 18px; line-height: 1; cursor: pointer; padding: 3px 6px; border-radius: 6px; }
#${IDS.panel} .iodine-close:hover { color: #fff; background: rgba(255, 255, 255, .08); }
#${IDS.panel} .iodine-row { margin-top: 13px; }
#${IDS.panel} .iodine-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 9px; font-size: 11px; letter-spacing: .08em; color: rgba(238, 241, 240, .7); }
#${IDS.panel} .iodine-value { font-variant-numeric: tabular-nums; }
#${IDS.panel} .iodine-chips { display: flex; flex-wrap: wrap; gap: 6px; }
#${IDS.panel} .iodine-chip { flex: 1 1 calc(50% - 6px); display: flex; align-items: center; gap: 6px; padding: 6px 7px; border-radius: 9px; border: 1px solid rgba(255, 255, 255, .12); background: rgba(255, 255, 255, .045); color: rgba(238, 241, 240, .78); font: inherit; font-size: 10.5px; line-height: 1.2; cursor: pointer; text-align: left; transition: border-color .15s ease, background .15s ease, color .15s ease; }
#${IDS.panel} .iodine-chip:hover { background: rgba(255, 255, 255, .08); color: #fff; }
#${IDS.panel} .iodine-chip[aria-pressed='true'] { border-color: var(--iodine-accent, #b98cff); background: var(--iodine-accent-soft, rgba(185, 140, 255, .16)); color: #fff; }
#${IDS.panel} .iodine-swatch { display: flex; flex: none; gap: 2px; }
#${IDS.panel} .iodine-swatch i { display: block; width: 7px; height: 7px; border-radius: 50%; border: 1px solid rgba(255, 255, 255, .22); }
#${IDS.panel} .iodine-chip img { flex: none; width: 24px; height: 14px; object-fit: cover; border-radius: 3px; opacity: .85; }
#${IDS.panel} input[type='range'] { appearance: none; display: block; width: 100%; height: 14px; margin: 0; padding: 0; background: transparent; cursor: pointer; }
#${IDS.panel} input[type='range']::-webkit-slider-runnable-track { height: 3px; border-radius: 2px; background: rgba(255, 255, 255, .2); }
#${IDS.panel} input[type='range']::-webkit-slider-thumb { appearance: none; width: 14px; height: 14px; margin-top: -5.5px; border: 0; border-radius: 50%; background: var(--iodine-accent, #c9a6ff); box-shadow: 0 0 10px var(--iodine-accent-soft, rgba(185, 140, 255, .8)); }
#${IDS.panel} input[type='range']::-moz-range-track { height: 3px; border-radius: 2px; background: rgba(255, 255, 255, .2); }
#${IDS.panel} input[type='range']::-moz-range-thumb { width: 14px; height: 14px; border: 0; border-radius: 50%; background: var(--iodine-accent, #c9a6ff); box-shadow: 0 0 10px var(--iodine-accent-soft, rgba(185, 140, 255, .8)); }
#${IDS.panel} .iodine-note { margin-top: 13px; font-size: 10px; line-height: 1.7; color: rgba(238, 241, 240, .58); }
#${IDS.panel} .iodine-switch { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
#${IDS.panel} .iodine-switch label { font-size: 11px; color: rgba(238, 241, 240, .7); }
#${IDS.panel} .iodine-switch input[type='checkbox'] { width: 15px; height: 15px; margin: 0; accent-color: var(--iodine-accent, #b98cff); cursor: pointer; }
#${IDS.panel} .iodine-reset { width: 100%; margin-top: 4px; padding: 7px 0; border-radius: 8px; border: 1px solid var(--iodine-accent-line, rgba(185, 140, 255, .22)); background: var(--iodine-accent-soft, rgba(185, 140, 255, .08)); color: #eef1f0; font-size: 11px; cursor: pointer; transition: background .15s ease, border-color .15s ease; }
#${IDS.panel} .iodine-reset:hover { background: var(--iodine-accent-soft, rgba(185, 140, 255, .16)); border-color: var(--iodine-accent, rgba(203, 166, 255, .48)); }
#${IDS.panel} .iodine-sequence { display: flex; align-items: center; justify-content: center; gap: 7px; width: 100%; margin-top: 8px; padding: 8px 0; border-radius: 9px; border: 1px solid rgba(255, 255, 255, .16); background: rgba(255, 255, 255, .05); color: rgba(238, 241, 240, .84); font: inherit; font-size: 11px; letter-spacing: .04em; cursor: pointer; transition: background .15s ease, border-color .15s ease, color .15s ease, box-shadow .15s ease; }
#${IDS.panel} .iodine-sequence:hover { background: rgba(255, 255, 255, .09); color: #fff; }
#${IDS.panel} .iodine-sequence[aria-pressed='true'] { border-color: var(--iodine-accent, #b98cff); background: var(--iodine-accent-soft, rgba(185, 140, 255, .16)); color: #fff; box-shadow: 0 0 14px var(--iodine-accent-soft, rgba(185, 140, 255, .28)); }
#${IDS.panel} .iodine-sequence svg { flex: none; opacity: .9; }
#${IDS.panel} .iodine-status { display: flex; align-items: center; gap: 8px; margin-top: 13px; padding: 7px 9px; border-radius: 8px; border: 1px solid rgba(255, 255, 255, .12); background: rgba(255, 255, 255, .05); font-size: 10px; color: rgba(238, 241, 240, .74); font-variant-numeric: tabular-nums; }
#${IDS.panel} .iodine-status-dot { flex: none; width: 6px; height: 6px; border-radius: 50%; background: #8f93a8; }
#${IDS.panel} .iodine-status[data-state='running'] .iodine-status-dot { background: var(--iodine-accent, #b98cff); box-shadow: 0 0 8px var(--iodine-accent-soft, rgba(185, 140, 255, .9)); }
#${IDS.panel} .iodine-status[data-state='paused'] .iodine-status-dot { background: #e0b98c; }
#${IDS.panel} .iodine-status[data-state='error'] .iodine-status-dot { background: #ff7a9c; box-shadow: 0 0 8px rgba(255, 122, 156, .7); }
#${IDS.panel} .iodine-status-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#${IDS.prep} {
  position: fixed; z-index: 6002; display: none; max-width: 260px;
  padding: 5px 10px; border-radius: 999px; border: 1px solid var(--iodine-accent-line, rgba(185, 140, 255, .3));
  background: rgba(14, 15, 18, .92); color: #eef1f0; font: 11px/1.4 -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  pointer-events: none;
}
#${IDS.prep}.show { display: block; }
@media (prefers-reduced-motion: reduce) {
  #${IDS.button}, #${IDS.panel}, #${IDS.panel} * { transition: none !important; }
}`;
    }

    function createSkin() {
      let state = { ...DEFAULTS }
      let copy = selectCopy()
      let scene = null
      let layersWrap = null
      const layers = []
      let active = 0
      let visibleVideo = null
      let fading = false
      let fadeTimer = 0
      let advanceTimer = 0
      let sequenceSkips = 0
      let watchdog = 0
      let still = null
      let glassStyle = null
      let panel = null
      let button = null
      let prepEl = null
      let prepTimer = 0
      let panelOpen = false
      let previousFocus = null
      let placementObserver = null
      let placementFrame = 0
      let localeObserver = null
      let gestureArmed = false
      let disposed = false
      let statusTimer = 0
      const surfaceCleanups = []

      const on = (target, type, listener, options) => {
        target.addEventListener(type, listener, options)
        surfaceCleanups.push(() => target.removeEventListener(type, listener, options))
      }

      const save = () => {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch { /* keep live value */ }
      }

      const load = () => {
        try {
          const raw = localStorage.getItem(STORAGE_KEY)
          return normalize(raw ? JSON.parse(raw) : {})
        } catch {
          return { ...DEFAULTS }
        }
      }

      const palette = () => PALETTES[state.scheme] ?? PALETTES.ink
      const appearance = () => (
        document.body?.hasAttribute('data-ds-dark-theme')
        || document.documentElement.hasAttribute('data-ds-dark-theme') ? 'dark' : 'light'
      )
      const videoMeta = () => VIDEOS.find((item) => item.id === state.video) ?? VIDEOS[0]
      const activeLayer = () => layers[active] ?? null

      // Playlist order is the chip order; the last clip wraps to the first.
      const nextVideoMeta = () => {
        const index = VIDEOS.findIndex((item) => item.id === state.video)
        return VIDEOS[(index + 1) % VIDEOS.length] ?? VIDEOS[0]
      }
      const sequenceLabel = () => {
        const index = VIDEOS.findIndex((item) => item.id === state.video)
        return copy.statusSequence
          .replace('{n}', String((index < 0 ? 0 : index) + 1))
          .replace('{total}', String(VIDEOS.length))
      }

      const applyAccent = () => {
        const accent = palette().accent[appearance()]
        const root = document.documentElement.style
        root.setProperty('--iodine-accent', accent)
        root.setProperty('--iodine-accent-soft', rgba(accent, 0.18))
        root.setProperty('--iodine-accent-line', rgba(accent, 0.38))
      }

      const videoKind = () => {
        if (!state.enabled) return 'off'
        const el = activeLayer()
        if (!el) return 'loading'
        if (el.error) return 'error'
        if (document.hidden || el.paused) return 'paused'
        return 'running'
      }

      const statusText = (kind) => {
        if (kind === 'off') return copy.statusOff
        if (kind === 'loading') return copy.statusLoading
        if (kind === 'error') return copy.statusError
        if (kind === 'paused') return copy.statusPaused
        const el = activeLayer()
        const parts = [copy.statusRunning]
        if (state.sequence) parts.push(sequenceLabel())
        if (el && el.videoWidth > 0) parts.push(`${el.videoWidth}×${el.videoHeight}`)
        if (el && Number.isFinite(el.duration) && el.duration > 0) {
          parts.push(`${Math.min(el.currentTime, el.duration).toFixed(1)} / ${el.duration.toFixed(1)} s`)
        }
        return parts.join(' · ')
      }

      const updateStatus = () => {
        const el = document.getElementById(`${IDS.panel}-status`)
        if (!el) return
        const kind = videoKind()
        el.dataset.state = kind
        const text = el.querySelector('.iodine-status-text')
        if (text) text.textContent = statusText(kind)
      }

      const videoBrightness = () => {
        const factor = state.brightness / 100
        return (0.72 * factor + 0.28).toFixed(2)
      }

      const applyFilters = () => {
        const brightness = videoBrightness()
        for (const el of layers) {
          el.style.filter = `blur(${state.blur}px) saturate(1.02) brightness(${brightness}) contrast(1.03)`
        }
        if (still) still.style.filter = `saturate(.95) brightness(${brightness}) contrast(1.03)`
      }

      const applyScene = () => {
        if (!scene) return
        scene.style.setProperty('--iodine-brightness', String(state.brightness / 100))
        applyFilters()
        syncPlayback()
        updateStatus()
      }

      const syncPlayback = () => {
        const el = activeLayer()
        if (!el) {
          updateStatus()
          return
        }
        if (!state.enabled || document.hidden || prefersReducedMotion()) {
          for (const layer of layers) { try { layer.pause() } catch { /* ignore */ } }
          updateStatus()
          return
        }
        try {
          const played = el.play()
          if (played && typeof played.catch === 'function') played.catch(() => { armFirstGesture() })
        } catch {
          armFirstGesture()
        }
        updateStatus()
      }

      const armFirstGesture = () => {
        if (gestureArmed) return
        gestureArmed = true
        const resume = () => {
          gestureArmed = false
          syncPlayback()
        }
        document.addEventListener('pointerdown', resume, { once: true, capture: true })
        surfaceCleanups.push(() => document.removeEventListener('pointerdown', resume, true))
      }

      const updateGlass = () => {
        if (glassStyle) glassStyle.textContent = sceneCss() + glassCss(state.scheme, state.glass)
      }

      const attachSource = (el, meta) => {
        if (el.dataset.source !== meta.src) {
          el.dataset.source = meta.src
          el.poster = meta.poster
          el.src = meta.src
          el.load()
        }
      }

      /**
       * Ask the Host to finish download + conversion before a media element
       * touches the URL. Blocking here is safe; blocking inside the media stack
       * while ffmpeg runs surfaces as PIPELINE_ERROR_READ.
       */
      const ensureReady = async (meta) => {
        try {
          const response = await fetch(meta.src, { method: 'HEAD', cache: 'no-store' })
          return response.ok
        } catch {
          // No fetch (test DOM) or a transport failure: let the media element
          // try the URL itself instead of blocking playback up front.
          return true
        }
      }

      const waitReady = (el, timeout = 120000) => new Promise((resolve) => {
        if (el.readyState >= 2) {
          resolve(true)
          return
        }
        let settled = false
        const done = (ok) => {
          if (settled) return
          settled = true
          el.removeEventListener('canplay', onReady)
          el.removeEventListener('error', onError)
          clearTimeout(timer)
          resolve(ok)
        }
        const onReady = () => done(true)
        const onError = () => done(false)
        const timer = setTimeout(() => done(false), timeout)
        el.addEventListener('canplay', onReady, { once: true })
        el.addEventListener('error', onError, { once: true })
      })

      const beginLoopFade = () => {
        const current = activeLayer()
        if (!current || fading) return
        const next = layers[1 - active]
        if (!next) return
        if (next.dataset.source !== current.dataset.source) {
          // The hidden layer may still hold a playlist clip; point it back at the
          // clip on screen so the wrap has a matching source to fade from.
          attachSource(next, videoMeta())
          return
        }
        if (next.readyState < 2 && !next.error) return
        try { next.currentTime = 0 } catch { return }
        try {
          const played = next.play()
          if (played && typeof played.catch === 'function') played.catch(() => {})
        } catch { return }
        fading = true
        next.classList.add('is-on')
        current.classList.remove('is-on')
        active = 1 - active
        window.clearTimeout(fadeTimer)
        fadeTimer = window.setTimeout(() => {
          try { current.pause() } catch { /* ignore */ }
          fading = false
        }, FADE_SECONDS * 1000 + 120)
        updateStatus()
      }

      // Playlist hand-over: the next clip crossfades in over the current one, so
      // two different-scene clips never meet at a hard cut.
      const beginSequenceFade = () => {
        if (!state.sequence || fading) return
        const current = activeLayer()
        if (!current) return
        const nextIndex = 1 - active
        const next = layers[nextIndex]
        if (!next) return
        const meta = nextVideoMeta()
        if (next.dataset.source !== meta.src) attachSource(next, meta)
        if (next.error) {
          // A broken clip must not stall the cycle: step past it.
          console.error('[iodine-skin] playlist clip failed', meta.id)
          sequenceSkips += 1
          if (sequenceSkips < VIDEOS.length) {
            state.video = meta.id
            save()
            syncVideoChips()
            window.clearTimeout(advanceTimer)
            advanceTimer = window.setTimeout(beginSequenceFade, 0)
          } else {
            sequenceSkips = 0
          }
          return
        }
        sequenceSkips = 0
        // The outgoing clip holds its last frame until the incoming one can paint.
        if (next.readyState < 2) {
          window.clearTimeout(advanceTimer)
          advanceTimer = window.setTimeout(beginSequenceFade, 160)
          return
        }
        try {
          next.currentTime = 0
          const played = next.play()
          if (played && typeof played.catch === 'function') played.catch(() => { armFirstGesture() })
        } catch { return }
        fading = true
        window.clearTimeout(fadeTimer)
        next.classList.add('is-on')
        current.classList.remove('is-on')
        active = nextIndex
        visibleVideo = meta.id
        state.video = meta.id
        save()
        syncVideoChips()
        fadeTimer = window.setTimeout(() => {
          try { current.pause() } catch { /* ignore */ }
          fading = false
        }, FADE_SECONDS * 1000 + 120)
        updateStatus()
      }

      const loopWatchdog = () => {
        if (!state.enabled || document.hidden || prefersReducedMotion() || fading) return
        const el = activeLayer()
        if (!el || !el.duration || el.seeking) return
        const remain = el.duration - el.currentTime
        const boundary = FADE_SECONDS * el.playbackRate
        if (state.sequence) {
          const next = layers[1 - active]
          const meta = nextVideoMeta()
          // Buffer the hand-over clip while the current one is still playing.
          if (next && remain <= PREROLL_SECONDS && next.dataset.source !== meta.src) attachSource(next, meta)
          if (remain <= boundary) beginSequenceFade()
          return
        }
        if (remain <= boundary) beginLoopFade()
      }

      const onClipEnded = () => {
        if (state.sequence) beginSequenceFade()
        else beginLoopFade()
      }

      const switchVideo = async (meta) => {
        if (!meta || meta.id === visibleVideo) return
        const nextIndex = 1 - active
        const next = layers[nextIndex]
        if (!next || !still) return
        const previous = state.video
        state.video = meta.id
        save()
        syncVideoChips()
        still.src = meta.poster
        const prepared = await ensureReady(meta)
        if (!prepared || disposed) {
          state.video = previous
          save()
          syncVideoChips()
          const fallback = VIDEOS.find((item) => item.id === previous) ?? VIDEOS[0]
          if (still) still.src = fallback.poster
          scene?.classList.add('is-fallback')
          console.error('[iodine-skin] video switch failed', meta.id)
          updateStatus()
          return
        }
        attachSource(next, meta)
        const ready = await waitReady(next)
        if (!ready || disposed) {
          state.video = previous
          save()
          syncVideoChips()
          const fallback = VIDEOS.find((item) => item.id === previous) ?? VIDEOS[0]
          attachSource(next, fallback)
          if (still) still.src = fallback.poster
          console.error('[iodine-skin] video switch failed', meta.id)
          return
        }
        const current = activeLayer()
        try { next.currentTime = 0 } catch { /* ignore */ }
        try {
          const played = next.play()
          if (played && typeof played.catch === 'function') played.catch(() => { armFirstGesture() })
        } catch { armFirstGesture() }
        fading = true
        window.clearTimeout(fadeTimer)
        next.classList.add('is-on')
        current?.classList.remove('is-on')
        scene?.classList.remove('is-fallback')
        active = nextIndex
        visibleVideo = meta.id
        fadeTimer = window.setTimeout(() => {
          try { current?.pause() } catch { /* ignore */ }
          // In playlist mode the hidden layer is re-pointed at the hand-over clip
          // by the watchdog, so only the single-clip wrap needs this.
          if (current && !state.sequence) attachSource(current, meta)
          fading = false
        }, FADE_SECONDS * 1000 + 120)
        updateStatus()
      }

      const mountScene = () => {
        const host = document.body
        if (!host || document.getElementById(IDS.scene)) return false
        const meta = videoMeta()

        scene = document.createElement('div')
        scene.id = IDS.scene
        scene.setAttribute('aria-hidden', 'true')

        still = document.createElement('img')
        still.className = 'iodine-still'
        still.alt = ''
        still.decoding = 'async'
        still.setAttribute('aria-hidden', 'true')
        still.src = meta.poster

        layersWrap = document.createElement('div')
        layersWrap.className = 'iodine-layers'

        for (let index = 0; index < 2; index += 1) {
          const el = document.createElement('video')
          el.className = 'iodine-video'
          el.muted = true
          el.defaultMuted = true
          el.volume = 0
          el.loop = false
          el.autoplay = false
          el.preload = 'auto'
          el.playsInline = true
          el.disablePictureInPicture = true
          el.setAttribute('muted', '')
          el.setAttribute('playsinline', '')
          el.setAttribute('aria-hidden', 'true')
          el.addEventListener('playing', () => {
            // Any successful playback means the poster fallback is no longer
            // needed, even if an earlier read failed while ffmpeg was running.
            if (el === activeLayer()) scene?.classList.remove('is-fallback')
            updateStatus()
          })
          el.addEventListener('pause', updateStatus)
          el.addEventListener('canplay', updateStatus)
          el.addEventListener('error', () => {
            if (el === activeLayer()) {
              scene?.classList.add('is-fallback')
              updateStatus()
              console.error('[iodine-skin] video failed', el.error?.code, el.error?.message)
            }
          })
          el.addEventListener('ended', () => { if (el === activeLayer()) onClipEnded() })
          layers.push(el)
          layersWrap.appendChild(el)
        }

        const scrim = document.createElement('div')
        scrim.className = 'iodine-scrim'
        const grain = document.createElement('div')
        grain.className = 'iodine-grain'
        const vignette = document.createElement('div')
        vignette.className = 'iodine-vignette'

        scene.append(still, layersWrap, scrim, grain, vignette)
        host.insertBefore(scene, host.firstChild)

        glassStyle = document.createElement('style')
        glassStyle.id = IDS.glass
        glassStyle.textContent = sceneCss() + glassCss(state.scheme, state.glass)
        ;(document.head || document.documentElement).appendChild(glassStyle)

        // Prime both layers with the selected clip; only the visible one plays.
        // The Host is asked to finish download + conversion first, so the media
        // element never reads a file that is still being written.
        active = 0
        visibleVideo = meta.id
        layers[0].classList.add('is-on')
        void ensureReady(meta).then(async (prepared) => {
          if (disposed) return
          if (!prepared) {
            scene?.classList.add('is-fallback')
            updateStatus()
            return
          }
          for (const el of layers) attachSource(el, meta)
          const ready = await waitReady(layers[0])
          if (disposed) return
          if (!ready) {
            scene?.classList.add('is-fallback')
            updateStatus()
            return
          }
          applyScene()
          updateStatus()
        })

        watchdog = window.setInterval(loopWatchdog, 120)
        applyScene()
        return true
      }

      let accountCard = null
      const EMAIL_RE = /[\w.*+-]+@[\w.-]+\.[A-Za-z]{2,}/

      // Locate the signed-in account card in the sidebar footer. It is a
      // button-like row that contains the masked email; the skin button is
      // overlayed on its right edge so it reads as part of the card.
      const findAccountCard = () => {
        if (accountCard && accountCard.isConnected && EMAIL_RE.test(accountCard.textContent ?? '')) {
          return accountCard
        }
        const scope = document.querySelector('[data-slot="sidebar"], aside, nav') ?? document.body
        let best = null
        let bestArea = Infinity
        for (const candidate of scope.querySelectorAll('button, [role="button"], a')) {
          if (!(candidate instanceof HTMLElement)) continue
          const rect = candidate.getBoundingClientRect()
          if (rect.width < 120 || rect.height < 28) continue
          if (rect.left > window.innerWidth * 0.45) continue
          if (rect.top < window.innerHeight * 0.45) continue
          if (!EMAIL_RE.test(candidate.textContent ?? '')) continue
          const area = rect.width * rect.height
          if (area < bestArea) {
            best = candidate
            bestArea = area
          }
        }
        accountCard = best
        return best
      }

      const placeButton = () => {
        if (!(button instanceof HTMLElement)) return
        const card = findAccountCard()
        if (card) {
          const rect = card.getBoundingClientRect()
          button.style.left = `${Math.round(rect.right - 38)}px`
          button.style.top = `${Math.round(rect.top + (rect.height - 30) / 2)}px`
          button.style.bottom = 'auto'
          return
        }
        const selectors = [
          '[data-slot="sidebar.settings"] button',
          '[data-testid="settings-trigger"]',
          '.VOzbGW_trigger',
        ]
        const trigger = selectors
          .map((selector) => document.querySelector(selector))
          .find((candidate) => candidate instanceof HTMLElement && candidate.getBoundingClientRect().width > 0)
        if (trigger instanceof HTMLElement) {
          const rect = trigger.getBoundingClientRect()
          button.style.left = `${Math.round(rect.right + 8)}px`
          button.style.top = `${Math.round(rect.top + rect.height / 2 - 15)}px`
          button.style.bottom = 'auto'
        } else {
          button.style.left = '16px'
          button.style.bottom = '16px'
          button.style.top = 'auto'
        }
        if (prepEl instanceof HTMLElement) {
          const rect = button.getBoundingClientRect()
          prepEl.style.left = `${Math.round(rect.left)}px`
          prepEl.style.top = `${Math.round(rect.top - 32)}px`
        }
      }

      const showPrep = (text, ms = 0) => {
        if (!(prepEl instanceof HTMLElement)) return
        prepEl.textContent = text
        prepEl.classList.add('show')
        window.clearTimeout(prepTimer)
        schedulePlace()
        if (ms > 0) {
          prepTimer = window.setTimeout(() => {
            prepEl?.classList.remove('show')
            if (prepEl) prepEl.textContent = ''
            schedulePlace()
          }, ms)
        }
      }

      const schedulePlace = () => {
        cancelAnimationFrame(placementFrame)
        placementFrame = requestAnimationFrame(placeButton)
      }

      const setPanelOpen = (open) => {
        if (!(button instanceof HTMLButtonElement) || !(panel instanceof HTMLElement)) return
        panelOpen = open
        panel.classList.toggle('open', open)
        button.classList.toggle('active', open)
        button.setAttribute('aria-expanded', String(open))
        if (open) {
          previousFocus = document.activeElement
          const rect = button.getBoundingClientRect()
          panel.style.left = `${Math.min(Math.max(12, rect.left - panel.offsetWidth + 34), window.innerWidth - panel.offsetWidth - 12)}px`
          panel.style.bottom = `${Math.max(12, window.innerHeight - rect.top + 10)}px`
          panel.querySelector('input')?.focus()
        } else if (previousFocus instanceof HTMLElement) {
          previousFocus.focus()
        }
      }

      let chipButtons = []
      let sequenceBtn = null
      const syncVideoChips = () => {
        for (const chip of chipButtons) {
          if (chip.dataset.video) chip.setAttribute('aria-pressed', String(chip.dataset.video === state.video))
        }
      }

      const mountUi = () => {
        if (document.getElementById(IDS.button)) return

        const style = document.createElement('style')
        style.id = IDS.uiStyle
        style.textContent = uiCss()
        ;(document.head || document.documentElement).appendChild(style)

        button = document.createElement('button')
        button.id = IDS.button
        button.type = 'button'
        button.title = copy.button
        button.setAttribute('aria-label', copy.button)
        button.setAttribute('aria-controls', IDS.panel)
        button.setAttribute('aria-expanded', 'false')
        button.innerHTML = FLASK_ICON

        prepEl = document.createElement('div')
        prepEl.id = IDS.prep
        prepEl.setAttribute('role', 'status')
        prepEl.setAttribute('aria-live', 'polite')

        const videoChips = VIDEOS.map((item) => (
          `<button class="iodine-chip" type="button" data-video="${item.id}" aria-pressed="false"><img src="${item.poster}" alt="" loading="lazy" /><span class="iodine-chip-label">${copy.videoNames[item.id] ?? item.id}</span></button>`
        )).join('')
        const schemeChips = SCHEMES.map((scheme) => {
          const item = PALETTES[scheme]
          const dots = item.swatch.map((color) => `<i style="background:${color}"></i>`).join('')
          return `<button class="iodine-chip" type="button" data-scheme="${scheme}" aria-pressed="false"><span class="iodine-swatch" aria-hidden="true">${dots}</span><span class="iodine-chip-label">${copy.schemeNames[scheme]}</span></button>`
        }).join('')

        panel = document.createElement('div')
        panel.id = IDS.panel
        panel.setAttribute('role', 'dialog')
        panel.setAttribute('aria-modal', 'false')
        panel.setAttribute('aria-label', copy.button)
        panel.innerHTML = `
          <div class="iodine-title"><span class="iodine-brand"><span class="iodine-dot"></span>IODINE <span class="iodine-mark">·</span> SKIN</span><button class="iodine-close" type="button" aria-label="${copy.close}">×</button></div>
          <div class="iodine-row"><div class="iodine-head"><span>${copy.video}</span></div><div class="iodine-chips">${videoChips}</div>
            <button type="button" class="iodine-sequence" data-role="sequence" aria-pressed="false"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2.9 6.6V3.6l2.4 1.5-2.4 1.5Z" fill="currentColor"/><path d="M9.4 3.4A5.2 5.2 0 1 0 13.4 8" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M11.2 2.5 13.3 5l-2.9.6" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="iodine-seq-label">${copy.sequence}</span></button>
          </div>
          <div class="iodine-row"><div class="iodine-head"><span>${copy.scheme}</span></div><div class="iodine-chips">${schemeChips}</div></div>
          <div class="iodine-row"><div class="iodine-head"><label for="${IDS.panel}-glass">${copy.glass}</label><output class="iodine-value" id="${IDS.panel}-glass-out" for="${IDS.panel}-glass"></output></div><input type="range" id="${IDS.panel}-glass" min="0" max="100" step="1" /></div>
          <div class="iodine-row"><div class="iodine-head"><label for="${IDS.panel}-brightness">${copy.brightness}</label><output class="iodine-value" id="${IDS.panel}-brightness-out" for="${IDS.panel}-brightness"></output></div><input type="range" id="${IDS.panel}-brightness" min="50" max="150" step="2" /></div>
          <div class="iodine-row"><div class="iodine-head"><label for="${IDS.panel}-blur">${copy.blur}</label><output class="iodine-value" id="${IDS.panel}-blur-out" for="${IDS.panel}-blur"></output></div><input type="range" id="${IDS.panel}-blur" min="0" max="16" step="1" /></div>
          <div class="iodine-row iodine-switch"><label for="${IDS.panel}-enabled">${copy.enable}</label><input type="checkbox" id="${IDS.panel}-enabled" /></div>
          <div class="iodine-row"><button type="button" class="iodine-reset">${copy.reset}</button></div>
          <div class="iodine-status" id="${IDS.panel}-status" data-state="loading"><span class="iodine-status-dot"></span><span class="iodine-status-text">${copy.statusLoading}</span></div>
          <p class="iodine-note">${copy.resetNote}<br>${copy.note}</p>`

        const host = document.body || document.documentElement
        host.append(button, prepEl, panel)

        chipButtons = [...panel.querySelectorAll('.iodine-chip')]
        sequenceBtn = panel.querySelector('button[data-role="sequence"]')
        const glassInput = panel.querySelector(`#${IDS.panel}-glass`)
        const brightnessInput = panel.querySelector(`#${IDS.panel}-brightness`)
        const blurInput = panel.querySelector(`#${IDS.panel}-blur`)
        const glassOut = panel.querySelector(`#${IDS.panel}-glass-out`)
        const brightnessOut = panel.querySelector(`#${IDS.panel}-brightness-out`)
        const blurOut = panel.querySelector(`#${IDS.panel}-blur-out`)
        const enabledBox = panel.querySelector(`#${IDS.panel}-enabled`)
        const resetBtn = panel.querySelector('.iodine-reset')

        const syncSequenceBtn = () => {
          if (!(sequenceBtn instanceof HTMLButtonElement)) return
          sequenceBtn.setAttribute('aria-pressed', String(state.sequence))
          const label = sequenceBtn.querySelector('.iodine-seq-label')
          if (label) label.textContent = `${copy.sequence} · ${state.sequence ? copy.on : copy.off}`
        }

        const syncUi = () => {
          glassInput.value = String(state.glass)
          brightnessInput.value = String(state.brightness)
          blurInput.value = String(state.blur)
          glassOut.textContent = `${state.glass}%`
          brightnessOut.textContent = `${state.brightness}%`
          blurOut.textContent = `${state.blur} px`
          enabledBox.checked = state.enabled
          syncVideoChips()
          syncSequenceBtn()
          for (const chip of chipButtons) {
            if (chip.dataset.scheme) chip.setAttribute('aria-pressed', String(chip.dataset.scheme === state.scheme))
          }
        }
        syncUi()

        const syncLocale = () => {
          copy = selectCopy()
          button.title = copy.button
          button.setAttribute('aria-label', copy.button)
          panel.setAttribute('aria-label', copy.button)
          panel.querySelector('.iodine-close')?.setAttribute('aria-label', copy.close)
          const labels = [
            ['glass', 'glass'], ['brightness', 'brightness'],
            ['blur', 'blur'], ['enabled', 'enable'],
          ]
          for (const [suffix, key] of labels) {
            const label = panel.querySelector(`label[for="${IDS.panel}-${suffix}"]`)
            if (label) label.textContent = copy[key]
          }
          for (const chip of chipButtons) {
            const label = chip.querySelector('.iodine-chip-label')
            if (!label) continue
            if (chip.dataset.video) label.textContent = copy.videoNames[chip.dataset.video] ?? chip.dataset.video
            else if (chip.dataset.scheme) label.textContent = copy.schemeNames[chip.dataset.scheme] ?? chip.dataset.scheme
          }
          resetBtn.textContent = copy.reset
          syncSequenceBtn()
          const note = panel.querySelector('.iodine-note')
          if (note) {
            note.replaceChildren(
              document.createTextNode(copy.resetNote),
              document.createElement('br'),
              document.createTextNode(copy.note),
            )
          }
          updateStatus()
        }
        syncLocale()

        localeObserver = new MutationObserver(syncLocale)
        localeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] })
        surfaceCleanups.push(() => { localeObserver?.disconnect() })

        const themeObserver = new MutationObserver(() => { applyAccent(); updateGlass() })
        themeObserver.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme'] })
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-ds-dark-theme'] })
        surfaceCleanups.push(() => { themeObserver.disconnect() })

        for (const chip of chipButtons) {
          if (chip.dataset.video) {
            on(chip, 'click', () => { void switchVideo(VIDEOS.find((item) => item.id === chip.dataset.video)) })
          } else if (chip.dataset.scheme) {
            on(chip, 'click', () => {
              if (state.scheme === chip.dataset.scheme) return
              state.scheme = chip.dataset.scheme
              save()
              syncUi()
              applyAccent()
              updateGlass()
            })
          }
        }

        on(sequenceBtn, 'click', () => {
          state.sequence = !state.sequence
          save()
          syncSequenceBtn()
          if (!state.sequence) {
            // Leave the hidden layer pointed at the clip in view, so the
            // single-clip wrap still has a matching source to fade from.
            const other = layers[1 - active]
            if (other) attachSource(other, videoMeta())
          }
          updateStatus()
        })

        on(glassInput, 'input', () => {
          state.glass = clamp(glassInput.value, 0, 100, DEFAULTS.glass)
          glassOut.textContent = `${state.glass}%`
          save()
          updateGlass()
        })
        on(brightnessInput, 'input', () => {
          state.brightness = clamp(brightnessInput.value, 50, 150, DEFAULTS.brightness)
          brightnessOut.textContent = `${state.brightness}%`
          save()
          applyScene()
        })
        on(blurInput, 'input', () => {
          state.blur = clamp(blurInput.value, 0, 16, DEFAULTS.blur)
          blurOut.textContent = `${state.blur} px`
          save()
          applyScene()
        })

        on(enabledBox, 'change', () => {
          state.enabled = enabledBox.checked
          save()
          applyEnabled()
        })
        on(resetBtn, 'click', () => {
          state = { ...DEFAULTS }
          save()
          syncUi()
          applyAccent()
          updateGlass()
          applyEnabled()
          applyScene()
          void switchVideo(videoMeta())
        })

        on(button, 'click', () => setPanelOpen(!panelOpen))
        on(panel.querySelector('.iodine-close'), 'click', () => setPanelOpen(false))
        on(document, 'click', (event) => {
          if (panelOpen && !panel.contains(event.target) && !button.contains(event.target)) setPanelOpen(false)
        })
        on(document, 'keydown', (event) => {
          if (!panelOpen) return
          if (event.key === 'Escape') {
            event.preventDefault()
            setPanelOpen(false)
            return
          }
          if (event.key !== 'Tab') return
          const focusable = [...panel.querySelectorAll('button, input')].filter((element) => !element.disabled)
          if (focusable.length === 0) return
          const first = focusable[0]
          const last = focusable[focusable.length - 1]
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first.focus()
          }
        })
        on(window, 'resize', () => { if (!panelOpen) schedulePlace() })

        placementObserver = new MutationObserver(schedulePlace)
        placementObserver.observe(host, { childList: true, subtree: true })
        schedulePlace()
        updateStatus()
      }

      const applyEnabled = () => {
        if (!document.getElementById(IDS.button)) mountUi()
        if (!state.enabled) {
          for (const el of layers) { try { el.pause() } catch { /* ignore */ } }
          scene?.remove()
          glassStyle?.remove()
          window.clearInterval(watchdog)
          window.clearTimeout(fadeTimer)
          window.clearTimeout(advanceTimer)
          watchdog = 0
          scene = null
          glassStyle = null
          layers.length = 0
          updateStatus()
          return
        }
        if (!document.getElementById(IDS.scene)) mountScene()
        updateStatus()
      }

      const ready = () => new Promise((resolve) => {
        if (document.body) { resolve(); return }
        document.addEventListener('DOMContentLoaded', resolve, { once: true })
      })

      /**
       * Download and convert every clip once, then report completion. A HEAD
       * request makes the Host fetch the upstream file and build its local
       * H.264 copy without sending the body to the browser.
       */
      const prepareLibrary = async () => {
        if (disposed) return
        let status = null
        try {
          const response = await fetch('/iodine-skin/packs/status', { cache: 'no-store' })
          if (response.ok) status = await response.json()
        } catch { /* Host not reachable yet */ }
        if (!status) return
        if (status.ready) {
          return
        }
        if (status.ffmpeg === false) {
          showPrep(copy.prepNoFfmpeg, 10000)
          return
        }
        const pending = status.packs.filter((pack) => !pack.ready)
        const failed = []
        for (let index = 0; index < pending.length; index += 1) {
          if (disposed) return
          const pack = pending[index]
          showPrep(`${copy.prepProgress} ${index + 1}/${pending.length} · ${copy.videoNames[pack.id] ?? pack.id}`)
          try {
            const response = await fetch(`/iodine-skin/packs/${pack.id}/loop.mp4`, {
              method: 'HEAD',
              cache: 'no-store',
            })
            if (!response.ok) failed.push(pack.id)
          } catch {
            failed.push(pack.id)
          }
        }
        if (disposed) return
        if (failed.length > 0) {
          showPrep(`${copy.prepFailed} (${failed.length})`, 10000)
          return
        }
        showPrep(copy.prepReady, 5000)
        // A clip that failed to decode before the conversion finished can be
        // retried now that its H.264 copy exists.
        if (scene?.classList.contains('is-fallback')) {
          const el = activeLayer()
          if (el) {
            scene.classList.remove('is-fallback')
            el.dataset.source = ''
            attachSource(el, videoMeta())
            void waitReady(el).then((ok) => {
              if (!ok || disposed) return
              el.classList.add('is-on')
              syncPlayback()
            })
          }
        }
        updateStatus()
      }

      const purge = () => {
        for (const id of [IDS.scene, IDS.glass, IDS.uiStyle, IDS.button, IDS.panel]) {
          try { document.getElementById(id)?.remove() } catch { /* ignore */ }
        }
      }

      const start = async () => {
        await ready()
        if (disposed) return
        purge()
        state = load()
        copy = selectCopy()
        applyAccent()
        applyEnabled()
        void prepareLibrary()
        statusTimer = window.setInterval(updateStatus, 500)
        on(document, 'visibilitychange', () => { syncPlayback(); updateStatus() })
        try {
          const query = window.matchMedia('(prefers-reduced-motion: reduce)')
          const onChange = () => { applyScene() }
          query.addEventListener?.('change', onChange)
          surfaceCleanups.push(() => { query.removeEventListener?.('change', onChange) })
        } catch { /* older engines */ }
        console.info('[iodine-skin] mounted', state.video, state.scheme)
      }

      const dispose = () => {
        disposed = true
        panelOpen = false
        window.clearInterval(statusTimer)
        window.clearInterval(watchdog)
        window.clearTimeout(fadeTimer)
        window.clearTimeout(advanceTimer)
        window.clearTimeout(prepTimer)
        statusTimer = 0
        watchdog = 0
        fadeTimer = 0
        advanceTimer = 0
        prepTimer = 0
        cancelAnimationFrame(placementFrame)
        while (surfaceCleanups.length > 0) {
          try { surfaceCleanups.pop()() } catch { /* keep tearing down */ }
        }
        try { placementObserver?.disconnect() } catch { /* ignore */ }
        try { localeObserver?.disconnect() } catch { /* ignore */ }
        placementObserver = null
        localeObserver = null
        for (const el of layers) {
          try { el.pause() } catch { /* ignore */ }
          el.removeAttribute('src')
          try { el.load() } catch { /* ignore */ }
        }
        layers.length = 0
        scene?.remove()
        glassStyle?.remove()
        document.getElementById(IDS.button)?.remove()
        document.getElementById(IDS.prep)?.remove()
        document.getElementById(IDS.panel)?.remove()
        document.getElementById(IDS.uiStyle)?.remove()
        const root = document.documentElement.style
        root.removeProperty('--iodine-accent')
        root.removeProperty('--iodine-accent-soft')
        root.removeProperty('--iodine-accent-line')
        scene = null
        still = null
        glassStyle = null
        panel = null
        button = null
        prepEl = null
      }

      return Object.freeze({ start, dispose, getState: () => ({ ...state }) })
    }

    return {
      inject: [],
      apply(ctx) {
        const skin = createSkin()
        void skin.start()
        ctx.effect(() => () => skin.dispose(), 'iodine-skin: browser surface')
      },
    }
  },
})
