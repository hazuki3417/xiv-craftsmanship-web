import type { Page } from "playwright";
import { save } from "../output.ts";
import { initialLoad } from "../scenarios/initial-load.ts";
import { interaction } from "../scenarios/interaction.ts";

export async function coverage(page: Page, dir: string, phase: string) {
  const session = await page.context().newCDPSession(page);
  const scripts = new Map<string, string>();
  const styles = new Map<string, string>();
  session.on("Debugger.scriptParsed", e => scripts.set(e.scriptId, e.url));
  session.on("CSS.styleSheetAdded", ({ header }) => styles.set(header.styleSheetId, header.sourceURL));
  session.on("CSS.styleSheetRemoved", e => styles.delete(e.styleSheetId));
  try {
    await session.send("DOM.enable");
    await session.send("CSS.enable");
    await session.send("Debugger.enable");
    await session.send("Debugger.setSkipAllPauses", { skip: true });
    await session.send("Profiler.enable");
    await session.send("Profiler.startPreciseCoverage", { detailed: true, callCount: true });
    await session.send("CSS.startRuleUsageTracking");
    await initialLoad(page);
    const scenario = phase === "interaction" ? await interaction(page) : null;
    const js = await session.send("Profiler.takePreciseCoverage");
    const css = await session.send("CSS.stopRuleUsageTracking");
    await session.send("Profiler.stopPreciseCoverage");
    const sources = [];
    for (const { scriptId, url } of js.result) {
      if (!scripts.has(scriptId)) continue;
      const { scriptSource } = await session.send("Debugger.getScriptSource", { scriptId });
      sources.push({ scriptId, url, scriptSource });
    }
    const sheets = [];
    for (const [styleSheetId, url] of styles) {
      const { text } = await session.send("CSS.getStyleSheetText", { styleSheetId });
      sheets.push({ styleSheetId, url, text });
    }
    if (!sources.length || !sheets.length || !css.ruleUsage.length) throw Error("Incomplete coverage");
    await save(dir, phase, { js, css, sources, sheets });
    return { scenario };
  } finally {
    await session.detach();
  }
}
