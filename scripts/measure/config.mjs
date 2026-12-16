import { resolve } from "node:path";

export const config = {
  subjectDir: resolve(process.env.MEASURE_SUBJECT_DIR || process.cwd()),
  baseURL: process.env.MEASURE_BASE_URL || "http://127.0.0.1:" + (process.env.INTEGRATION_WEB_PORT || "3002"),
  viewport: { width: 1440, height: 900 },
  locale: "ja-JP",
  timeout: 20_000,
  runs: { network: 3, coverage: 1, performance: 3, memory: 1, bundle: 1, lighthouse: 3 },
  headless: true,
  scenario: { root: "アイアンプレート", child: "アイアンインゴット", initial: 1, updated: 10 },
};
