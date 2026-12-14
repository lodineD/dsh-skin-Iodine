# Publishing checklist

The package ships **no media**; only code, locales, docs, icon and license files.
Videos are downloaded at first use by the Host route from
`raw.githubusercontent.com/wynneceles/ai-boot-animations`.

## 1. Verify the tarball

```powershell
npm pack --dry-run
```

Expected: no `.mp4` / `.jpg` / `node_modules` entries; package size well under
1 MB. The important entries are `plugin/index.js`, `plugin/client.js`,
`cordis.patch.yml`, `locale/*.json`, `docs/`, `icon.svg`, `README.md`,
`LICENSE`, `THIRD_PARTY_NOTICES.md`.

## 2. Publish to npm

```powershell
npm login
npm publish --access public
```

`iodine-skin` was free on the public registry when checked; if it is taken,
rename the package (and the ModuleLoader `id`, the patch row and the Host
`export const name`) before publishing.

## 3. Install in DSH

- Plugin manager → 添加插件 → `iodine-skin` (or `iodine-skin@0.6.2`), or:
  `dsh plugin --profile desktop add iodine-skin`
- Then open the flask button on the right edge of the sidebar account card.
- The first video selection downloads that pack into
  `<DSH_HOME>/skins/iodine-skin/packs/<pack>/`; later launches are offline.

## 4. Marketplace listing (optional)

Community indexes (e.g. dshmarket/dshhub style sites) read the npm package and/or
a public repository. A repository is recommended for issue reports and the
license/attribution files; keep `README.md` and `THIRD_PARTY_NOTICES.md` at the
root so the listing can show them.

## 5. IP checks before publishing

- No video/image files are in `files` or the tarball.
- `THIRD_PARTY_NOTICES.md` credits polyprism (MIT), ai-boot-animations
  (CC BY-NC-ND 4.0), open-sea-skin (MIT), and the character-design credits.
- The plugin description and details state that videos are downloaded from the
  upstream project, not bundled.
- Do not add a "sample video" or a screen recording of the CC media to the npm
  package unless you have the rights to redistribute it.
