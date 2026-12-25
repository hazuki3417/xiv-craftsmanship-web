import { chromium } from "playwright";
import { config } from "./config.mjs";

export async function withBrowser(measure) {
  const browser = await chromium.launch({ headless: config.headless });
  try {
    const { baseURL, viewport, locale, timeout } = config;
    const context = await browser.newContext({ baseURL, viewport, locale });
    context.setDefaultTimeout(timeout);
    const result = await measure(await context.newPage());
    return { chromium: browser.version(), ...result };
  } finally {
    await browser.close();
  }
}
