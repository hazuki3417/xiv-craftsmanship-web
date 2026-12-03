# Storybook VRT / Interaction

The structure follows `hazuki3417/memoria-web` `develop` as of 2026-12-03.

- `.storybook/responsiveViewports.ts` defines Compact 375×812, Medium 1024×768, Wide 1440×900.
- `vitest.storybook.config.ts` and `.storybook/vitest.setup.ts` run Storybook play interactions in Chromium.
- `tests/vrt/storybook.spec.mts` discovers opt-in `vrt` Storybook entries. `capture.ts` records every target in all three viewports.
- `playwright.vrt.config.ts` starts Storybook and defines browser, locale, snapshot, and reporting policy.
- `compose.yaml` isolates VRT within a fixed Playwright image and Node.js 24.
- CI includes independent Storybook interaction and VRT workflows.

Playwright **does not run end-to-end user journeys** in this project: its only role is to capture and compare Storybook canvases.

## Usage

```sh
npm ci
npx playwright install chromium
npm run test:interaction
npm run test:visual:update   # candidate capture only
npm run test:visual          # compare approved PNGs
npm run test:visual:report

docker compose --profile vrt run --rm -e VRT_UPDATE=1 vrt
docker compose --profile vrt run --rm vrt
```

VRT is opt-in with Story-level `tags: ["vrt"]`. Interaction Storybook `play` tests remain separate. For portal displays, the auxiliary `vrt-modal` or `vrt-menu` tag changes the visibility check.

No baseline is accepted automatically. Use an identical Docker/browser/font setup to generate candidate screenshots, visually review them, and commit only approved PNGs under `tests/vrt/baselines/`. Currently the UI is provisional: its two VisualDefault stories are deliberately **not** tagged `vrt`, and **no baselines are committed**. With zero opt-in VRT stories, the VRT runner records one skipped placeholder test; no screenshots are generated and no candidate Artifact is required. When later UI stories opt into VRT before any baselines exist, PR CI generates unapproved candidate screenshots for review instead of comparing. This is NOT a successful baseline comparison. A green workflow at that stage is not proof of visual regression comparison. The manual generate workflow can upload candidate PNG artifacts once the workflow exists on the default branch. The Artifact upload uses `if-no-files-found: warn` because zero VRT stories is a valid transitional state.

No app E2E tests are introduced. Browser-based interaction tests run only against isolated Storybook components.
