# Storybook VRT / Interaction

This suite verifies isolated Storybook stories in shared responsive viewports.

- `.storybook/responsiveViewports.ts` defines Compact 375×812, Medium 1024×768, Wide 1440×900.
- `vitest.storybook.config.ts` and `.storybook/vitest.setup.ts` run Storybook play interactions in Chromium at all three shared responsive viewports. Visual themes remain covered by VRT, not duplicated in interaction tests.
- `tests/vrt/storybook.spec.mts` discovers opt-in `vrt` Storybook entries. `capture.ts` records every target in all three viewports and both light/dark color schemes.
- `playwright.vrt.config.ts` starts Storybook and defines browser, locale, snapshot, and reporting policy.
- `compose.yaml` isolates VRT within a fixed Playwright image and Node.js 24.
- CI includes independent Storybook interaction and VRT workflows.

This VRT suite only captures and compares Storybook canvases. Application E2E uses a separate Playwright configuration and real published Web/API/DB images; see [integration testing](../../docs/integration-testing.md).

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

Visual stories use `tags: ["visual", "vrt"]` and render their intended state directly through args or render; they must not define or inherit `play`. Interaction stories use `tags: ["interaction"]` and `play` to verify behavior; the Vitest addon includes only that tag. The two categories are mutually exclusive. Name interaction exports with the `Interaction` prefix or suffix; retain existing visual export names to preserve snapshot IDs. For portal displays, auxiliary `vrt-modal`, `vrt-menu`, or `vrt-search-open` tags identify visibility checks. A source-level story contract test checks the categories before unit tests pass.

Normal development PRs target `develop`; release PRs target `main`. VRT comparison runs for both. The issue-comment automation is loaded from the default branch (`develop`) and explicitly checks out the requested target. Candidate PRs target that same working branch, not the default branch unless explicitly requested.

No baseline is accepted automatically. Request candidates using `/vrt baseline <target-branch>` in issue #32, or run the VRT baseline request workflow manually. Review the generated candidate PR and merge only approved PNGs under `tests/vrt/baselines/`. PR CI generates unapproved candidates if no approved PNG exists; success in that mode is not a successful baseline comparison. When approved PNGs exist, CI compares against them. With no opt-in VRT stories, the runner records one skipped placeholder test.

The Storybook color scheme global controls visual captures. Its default `interactive` mode leaves the provider unforced, while VRT explicitly sets light/dark and checks the applied Mantine color scheme. Stories testing theme switching use `allowColorSchemeToggle` to keep the provider unforced. Visual stories should not duplicate light/dark variants because VRT covers both automatically.

Storybook interaction tests run against isolated stories, not the real three-layer environment. Do not duplicate their exhaustive UI checks or VRT captures in application E2E.
