// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MaterialManagerContext } from "@/providers/MaterialManagerContext";
import type { MaterialManagerContextType } from "@/providers/MaterialManagerContext";
import { useMaterialManager } from "./useMaterialManager";

let observed: MaterialManagerContextType | undefined;

const HookHarness = () => {
  observed = useMaterialManager();
  return null;
};

describe("useMaterialManager", () => {
  let container: HTMLDivElement;
  let root: ReturnType<typeof createRoot>;

  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    observed = undefined;
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it("returns the context supplied by MaterialManagerContext.Provider", () => {
    const context: MaterialManagerContextType = {
      value: { recipes: [] },
      action: {
        add: () => {},
        remove: () => {},
        fetch: () => { throw new Error("unused"); },
        dispatch: () => {},
        aggregate: () => [],
        clear: () => {},
      },
    };

    act(() => {
      root.render(
        createElement(MaterialManagerContext.Provider, { value: context }, createElement(HookHarness)),
      );
    });

    expect(observed).toBe(context);
  });

  it("rejects use without MaterialManagerContext.Provider", () => {
    expect(() => act(() => root.render(createElement(HookHarness)))).toThrow(
      "useMaterialManager must be used within a MaterialManagerProvider",
    );
  });
});
