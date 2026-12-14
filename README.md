<p align="center">
  <a href="https://github.com/lodineD/dsh-skin-Iodine/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/lodineD/dsh-skin-Iodine/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://www.npmjs.com/package/iodine-skin"><img alt="npm" src="https://img.shields.io/npm/v/iodine-skin"></a>
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

# Iodine skin · 玻璃皮肤

一个 DSH 皮肤：把背景视频原色铺在 Harness 工作区后面，再用一层可调强度的玻璃把
界面罩起来。玻璃配色取自 polyprism 的四套语义主题：**Ink 玄紫 / Youlin 幽林 /
Caomo 草墨 / Frost 冰霜**。

**安装包不含任何视频。** 4 段背景视频首次选用时由 Host 从上游 `wynneceles/ai-boot-animations`
下载到本地缓存（`<DSH_HOME>/skins/iodine-skin/packs/<pack>/`），之后离线可用：

| 视频 | 上游文件 | 时长 |
| --- | --- | --- |
| Gemini 双剑 | `antigravity/assets/loop.mp4` | 8.0 s |
| DeepSeek 弓手 | `deepseek/assets/loop.mp4` | 4.1 s |
| Claude 月下 | `claude/assets/loop.mp4` | 5.8 s |
| Codex 塔罗 | `codex/assets/loop.mp4` | 4.0 s |

## 安装

在 Harness「插件 → 添加插件」里填包名，或在运行 `dsh` 的电脑上：

```powershell
dsh plugin --profile desktop add iodine-skin
```

安装后在侧栏账户卡片的最右边点烧瓶图标打开设置，第一次选择某段视频会等待几秒下载。
同一页面只应启用一个换肤插件（与 `open-sea-skin` 会互相覆盖玻璃变量）。

## 播放与循环

- 场景里有两个 `<video>` 层，同一时间只有一个在画面上播放。
- 当前视频剩余 `0.8 s × 播放速率` 时，另一层从 0 开始播放并交叉淡化 0.8 秒；循环点
  没有 seek、没有黑帧。
- 切换视频走同一条交叉淡化路径；四段连播按 Gemini → DeepSeek → Claude → Codex
  接力，段间 0.8 秒淡化。
- 页面隐藏或系统启用「减少动态效果」时暂停；恢复后继续。
- 上游 loop.mp4 是 **HEVC/H.265**，Chromium 无法解码；Host 会在首次使用时用本机 `ffmpeg` 转成 **H.264**（`loop.h264.mp4`）再交给浏览器。转换只发生在本地缓存，不上传、不分发。
- 如果本机没有 `ffmpeg`，视频会退回海报帧；安装 ffmpeg（`winget install Gyan.FFmpeg`）后重新选择该视频即可。
- 首次启动会自动准备全部 4 段视频：逐段下载 + 转码，烧瓶按钮旁显示 `正在准备视频 n/4`，全部成功后才显示 `安装完成 · 4 段视频已就绪`；全部就绪后启动不再重复准备。
- 视频来源是低码率循环素材，首次下载/转码后会缓存在本地，后续不再联网。

## 调节项

| 控件 | 默认 | 作用 |
| --- | --- | --- |
| 背景视频 | Gemini 双剑 | Gemini / DeepSeek / Claude / Codex，缩略图点选（首次自动下载） |
| 四段连播 | 关 | 四段依次接力循环，段间 0.8 秒交叉淡化；关掉则单段自循环 |
| 界面配色 | Ink | Ink 玄紫 / Youlin 幽林 / Caomo 草墨 / Frost 冰霜，只染界面玻璃，不染视频 |
| 毛玻璃强度 | 56 | 外壳玻璃 alpha，**0–100**；0 完全透明，100 完全盖住背景 |
| 亮度 | 112% | 视频亮度与暗角的整体提亮（50%–150%） |
| 柔焦 | 0 px | 视频模糊半径（0–16），默认不模糊，保持原片焦点 |
| 启用皮肤 | 开 | 关闭皮肤但保留设置入口 |

面板底部状态行报告播放状态与分辨率/进度；取不到视频时会显示失败原因并退回海报帧。

## 结构

```
plugin/index.js      Host：/iodine-skin/packs/<id>/<file> 按需下载 + Range 服务
plugin/client.js     浏览器：双层视频、交叉淡化、玻璃 token、设置面板
locale/              插件管理页标题与描述
docs/DETAIL.md       插件详情页正文
test/route.test.mjs  路由与下载白名单测试
```

Host 只接受 4 个 pack × `loop.mp4` / `preview.jpg` / `LICENSE.md` 的白名单路径，
不代理任意 URL；下载并发去重、原子落盘（临时文件 + rename），失败返回 502。

## 开发校验

```powershell
node --check plugin/index.js
node --check plugin/client.js
node test/route.test.mjs
```

## 许可与致谢

本插件代码 MIT。**安装包不含视频**，视频按 CC BY-NC-ND 4.0 由用户本机从上游下载，
不再分发；完整归属与许可见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

- [polyprism](https://github.com/mantoufan/polyprism)（MIT，Copyright (c) 2026 Polyprism Contributors）：
  media-pack 目录、上游下载路径与「下载到用户目录」的做法；四套配色取自其 `themes/*.json`。
- [ai-boot-animations](https://github.com/wynneceles/ai-boot-animations)（CC BY-NC-ND 4.0）：
  四段循环视频与预览图；角色设定归属上游及其署名作者（Claude / Kimi / Codex 设定来自 B 站 ZipZipPipe）。
- [open-sea-skin](https://github.com/d-dev0101/open-sea-skin)（MIT，d-dev0101）：
  外壳透明选择器与玻璃 token 覆盖结构、设置入口的放置交互。
- 早期版本的雨林视频来自 [yzhanBG](https://github.com/mantoufan/yzhanBG)（MIT），本版本已删除。

发布步骤见 [PUBLISHING.md](PUBLISHING.md)。
