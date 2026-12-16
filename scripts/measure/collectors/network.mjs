import { save } from "../output.mjs";
import { initialLoad } from "../scenarios/initial-load.mjs";
import { interaction } from "../scenarios/interaction.mjs";

const events = [
  "Network.requestWillBeSent", "Network.requestWillBeSentExtraInfo",
  "Network.requestServedFromCache", "Network.responseReceived",
  "Network.responseReceivedExtraInfo", "Network.dataReceived",
  "Network.loadingFinished", "Network.loadingFailed", "Network.resourceChangedPriority",
  "Page.domContentEventFired", "Page.loadEventFired", "Page.frameNavigated",
];

export async function record(session, dir, actions) {
  const phases = { "initial-load": [], reload: [], interaction: [] };
  let current = phases["initial-load"];
  const owners = new Map();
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

/** @param {import("playwright").Page} page */
export async function network(page, dir) {
  const session = await page.context().newCDPSession(page);
  return record(session, dir, {
    load: () => initialLoad(page),
    reload: () => initialLoad(page, true),
    interact: () => interaction(page),
  });
}
