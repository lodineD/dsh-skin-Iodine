# Third-party notices and attributions

This package is MIT-licensed code. It **ships no video, image, or font files**.
The backdrop loops are downloaded at runtime from their upstream repositories,
once per user, into `<DSH_HOME>/skins/iodine-skin/packs/<pack>/`.

## 1. Backdrop media — CC BY-NC-ND 4.0 (not MIT)

The four backdrop loops and their preview images come from
[`wynneceles/ai-boot-animations`](https://github.com/wynneceles/ai-boot-animations):

| Pack | Upstream files |
| --- | --- |
| Gemini 双剑 | `antigravity/assets/loop.mp4`, `antigravity/docs/preview.jpg` |
| DeepSeek 弓手 | `deepseek/assets/loop.mp4`, `deepseek/docs/preview.jpg` |
| Claude 月下 | `claude/assets/loop.mp4`, `claude/docs/preview.jpg` |
| Codex 塔罗 | `codex/assets/loop.mp4`, `codex/docs/preview.jpg` |

- **License: CC BY-NC-ND 4.0** (Attribution-NonCommercial-NoDerivatives 4.0
  International), <https://creativecommons.org/licenses/by-nc-nd/4.0/>.
- **Attribution:** animation and character designs by the upstream project and
  its credited artists. Per the upstream `ASSETS.md`, the Claude, Kimi and Codex
  character designs originate from Bilibili creator **ZipZipPipe**
  (<https://space.bilibili.com/4168597>); WorkBuddy and Cursor designs are
  original to the upstream project. Character designs remain the property of
  their authors.
- **Trademarks:** Claude, Codex, Gemini, DeepSeek and related names are
  trademarks of their respective companies. This project is an unofficial
  fan-made skin and is not affiliated with or endorsed by them.
- **What this plugin does:** it asks the user's own Host process to fetch the
  upstream file verbatim on first use and caches it locally. It does not bundle,
  sell or redistribute the media. Because the upstream loops are HEVC/H.265 and
  Chromium cannot decode them, the Host may convert the cached copy to H.264 with
  the user's own ffmpeg; that converted file stays inside the user's private cache
  and is never uploaded, shared or redistributed. All rights and attribution
  remain with the upstream authors; users remain bound by CC BY-NC-ND 4.0
  (non-commercial, no redistribution of modified copies).
- If you are an upstream author and want a file removed from the catalog, open
  an issue on this project and the URL will be dropped.

## 2. Media-pack catalog, download approach and palettes — MIT

Adapted from **polyprism** (MIT, Copyright (c) 2026 Polyprism Contributors,
<https://github.com/mantoufan/polyprism>):

- the media-pack catalog (`gemini` → `antigravity`, `deepseek`, `claude`,
  `codex`), the exact upstream `loop.mp4` / `preview.jpg` paths, and the
  "download the pack locally under the user directory" approach;
- the four interface palettes **Ink / Youlin / Caomo / Frost**, taken from
  polyprism's `themes/*.json` and mapped onto Harness `--dsw-*` tokens.

## 3. Shell transparency and settings-entry pattern — MIT

Adapted from **open-sea-skin** 1.2.7 by d-dev0101 (MIT,
<https://github.com/d-dev0101/open-sea-skin>):

- the DSH shell/AppFrame transparency selector set and the glass-token override
  structure;
- the "place a small settings entry next to the sidebar trigger" interaction
  pattern (here extended to sit inside the account card).

## 4. Earlier rain video (no longer used)

Earlier development versions used `forest-rain.mp4` from polyprism, whose
upstream is [`mantoufan/yzhanBG`](https://github.com/mantoufan/yzhanBG)
(`docs/bg/3.mp4`, MIT). The rain backdrop and its slider were removed; no rain
media is downloaded or referenced by this release.

## 5. No third-party fonts or libraries

The skin ships no JavaScript libraries, fonts, or remote scripts. The scene is
two `<video>` elements plus CSS gradients, a CSS-drawn vignette, and an inline
SVG noise texture.
