import "@mantine/core/styles.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { mantineHtmlProps } from "@mantine/core";

import { MockApiProvider } from "@/infrastructure/api/mocks/MockApiProvider";
import { AppThemeProvider } from "@/providers/AppThemeProvider";

export const metadata: Metadata = {
  title: "XIV Craftsmanship",
  description: "FFXIVの製作計画と必要素材の管理",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja" {...mantineHtmlProps}>
      <body>
        <AppThemeProvider>
          <MockApiProvider>{children}</MockApiProvider>
        </AppThemeProvider>
      </body>
    </html>
  );
}
