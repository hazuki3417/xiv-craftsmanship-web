import {
  AppShell,
  localStorageColorSchemeManager,
  type MantineColorScheme,
  MantineProvider,
} from "@mantine/core"
import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { ApplicationHeader } from "./ApplicationHeader"

function renderHeader(colorScheme: MantineColorScheme) {
  return renderToString(
    <MantineProvider
      defaultColorScheme="auto"
      colorSchemeManager={{
        ...localStorageColorSchemeManager(),
        get: () => colorScheme,
      }}
    >
      <AppShell header={{ height: 40 }}>
        <ApplicationHeader />
      </AppShell>
    </MantineProvider>,
  )
}

describe("ApplicationHeader SSR", () => {
  it("renders the same markup for auto and stored light/dark schemes", () => {
    const markup = renderHeader("auto")
    expect(renderHeader("light")).toBe(markup)
    expect(renderHeader("dark")).toBe(markup)
    expect(markup).toContain('aria-label="ダークモードに切り替える"')
    expect(markup).toContain('aria-label="ライトモードに切り替える"')
  })
})
