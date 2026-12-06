import "@mantine/core/styles.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { mantineHtmlProps } from "@mantine/core";
import Script from "next/script";

import { MockApiProvider } from "@/infrastructure/api/mocks/MockApiProvider";
import { AppThemeProvider } from "@/providers/AppThemeProvider";

// Match MantineProvider's default localStorage manager and auto color scheme.
const colorSchemeBootstrap = `
try {
  var saved = window.localStorage.getItem("mantine-color-scheme-value");
  var scheme = saved === "light" || saved === "dark" || saved === "auto" ? saved : "auto";
  var resolved = scheme === "auto"
    ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
    : scheme;
  document.documentElement.setAttribute("data-mantine-color-scheme", resolved);
} catch (_) {}
`;

export const metadata: Metadata = {
  title: "XIV Craftsmanship",
  description: "FFXIVの製作計画と必要素材の管理",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja" {...mantineHtmlProps}>
      <body>
        <Script id="mantine-color-scheme" strategy="beforeInteractive">{colorSchemeBootstrap}</Script>
        <AppThemeProvider>
          <MockApiProvider>{children}</MockApiProvider>
        </AppThemeProvider>
      </body>
    </html>
  );
}
