# 碘雾皮肤 · 玻璃皮肤

把背景视频原色铺在 Harness 工作区后面，再用一层可调强度的玻璃罩住界面。视频不
染色；玻璃配色从 polyprism 的四套语义主题中选：Ink 玄紫、Youlin 幽林、Caomo
草墨、Frost 冰霜。

## 它做什么

- 4 段背景循环视频：Gemini 双剑、DeepSeek 弓手、Claude 月下、Codex 塔罗。
  **安装包不含视频**：首次选用时由 Host 从上游下载到
  `<DSH_HOME>/skins/iodine-skin/packs/`，之后本机离线复用。
- 两层 `<video>` 交叉淡化：循环点和切换视频时都是 0.8 秒淡入淡出，不闪黑、不跳帧。
- **四段连播**可选：Gemini → DeepSeek → Claude → Codex → 回到 Gemini，一段播完
  淡化到下一段，段间同样 0.8 秒交叉淡化（下一段提前 3 秒预缓冲，接力不等网络）。
- 覆盖 Harness 的背景与玻璃变量：侧栏、会话区、卡片、输入框和弹层都变成半透明
  玻璃，色调跟随所选配色；毛玻璃强度 0–100 可调（0 完全透明）。
- 侧栏账户卡片最右侧的烧瓶图标打开面板：选视频、选配色、调毛玻璃强度、亮度、
  柔焦，开关皮肤与四段连播。
- 面板底部的状态行报告播放状态与分辨率/进度；视频取不到时退回海报帧。
- 所有调节即时生效并写入本地存储，刷新、重启后保留。

## 使用

1. 刷新已安装插件的页面，侧栏账户卡片最右侧出现烧瓶图标。
2. 默认：Gemini / Ink / 毛玻璃 56 / 亮度 112 / 柔焦 0。
3. 第一次选择某段视频会等待几秒下载；之后的循环与切换都在本地完成。
4. 换视频只换背景；换配色只换界面玻璃。两者互不影响。
5. 觉得暗就调高「亮度」或降低「毛玻璃强度」；暂时关闭用「启用皮肤」。

## 视频来源与致谢

- 视频来自 [wynneceles/ai-boot-animations](https://github.com/wynneceles/ai-boot-animations)，
  许可 **CC BY-NC-ND 4.0**：不得商用、不得分发修改版。本插件不打包、不改动这些
  视频，只在你首次使用时把上游文件原样下载到本机缓存。
- media-pack 目录、上游路径与「下载到用户目录」的做法来自
  [polyprism](https://github.com/mantoufan/polyprism)（MIT，Copyright (c) 2026
  Polyprism Contributors）；四套配色取自它的 `themes/*.json`。
- 外壳透明选择器与玻璃 token 覆盖结构、设置入口的放置交互来自
  [open-sea-skin](https://github.com/d-dev0101/open-sea-skin)（MIT）。
- 角色设定归属上游及其署名作者（Claude / Kimi / Codex 设定来自 B 站 ZipZipPipe）。
  Claude、Codex、Gemini、DeepSeek 等名称是各自公司的商标，本项目为非官方同人皮肤。

## 边界

- 同一页面不要同时启用其他换肤插件（例如 `open-sea-skin`）：它们覆盖同一组
  `--dsw-*` 玻璃变量和页面背景，同时启用会互相抢画面。
- 首次启动会自动下载并转码全部 4 段视频，烧瓶按钮旁显示进度；每段下载完整且转码后可播放，才会提示 `安装完成`。
- 首次下载需要能访问 `raw.githubusercontent.com`；下载失败的视频会提示并退回海报帧。
- 上游视频为 HEVC/H.265，Chromium 默认不能解码。Host 会用本机 `ffmpeg` 在本地缓存中转成 H.264（`loop.h264.mp4`，不上传、不分发）；没有 ffmpeg 时视频会退回海报帧。
- 视频为 1920×1080；全屏显示会按比例放大。
- 页面隐藏或系统要求减少动态效果时暂停，避免持续占用 GPU。
- 皮肤只改视觉层，不读写会话内容；设置只存在浏览器本地。
- 插件行显示标题与描述来自 `locale/zh.json`、`locale/en.json`。
