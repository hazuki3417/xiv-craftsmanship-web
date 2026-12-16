import type { CDPSession, Page } from "playwright";
import { save } from "../output.ts";
import { initialLoad } from "../scenarios/initial-load.ts";
import { interaction } from "../scenarios/interaction.ts";

const events = [
  "Network.requestWillBeSent", "Network.requestWillBeSentExtraInfo",
  "Network.requestServedFromCache", "Network.responseReceived",
  "Network.responseReceivedExtraInfo", "Network.dataReceived",
  "Network.loadingFinished", "Network.loadingFailed", "Network.resourceChangedPriority",
  "Page.domContentEventFired", "Page.loadEventFired", "Page.frameNavigated",
] as const;

type Entry = { method: string; params: unknown };

export async function record(session: CDPSession, dir: string, actions: {
  load: () => Promise<void>;
  reload: () => Promise<void>;
  interact: () => Promise<unknown>;
}) {
  const phases: Record<string, Entry[]> = { "initial-load": [], reload: [], interaction: [] };
  let current = phases["initial-load"];
  const owners = new Map<string, Entry[]>();
  for (const method of events) {
    session.on(method, params => {
      // ExtraInfo and completion events may cross a phase boundary.
      const id = "requestId" in params ? params.requestId : undefined;
      if (id && !owners.has(id)) owners.set(id, current);
      const entries = (id && owners.get(id)) || current;
      entries.push({ method, params });
    });
  }
  try {
    await session.send("Network.enable");
    await session.send("Page.enable");
    await actions.load();
    current = phases.reload;
    await actions.reload();
    current = phases.interaction;
    const scenario = await actions.interact();
    // Flush protocol messages without disabling the HTTP cache or intercepting requests.
    await session.send("Page.getFrameTree");
    for (const [phase, entries] of Object.entries(phases)) {
      if (!entries.some(e => e.method === "Network.requestWillBeSent")) {
        throw new Error("No requests recorded for " + phase);
      }
      await save(dir, phase, entries);
    }
    return { scenario };
  } finally {
    await session.detach();
  }
}

export async function network(page: Page, dir: string) {
  const session = await page.context().newCDPSession(page);
  return record(session, dir, {
    load: () => initialLoad(page),
    reload: () => initialLoad(page, true),
    interact: () => interaction(page),
  });
}
