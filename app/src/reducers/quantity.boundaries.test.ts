import { describe, expect, it } from "vitest";
import { reducer } from "./quantity";

describe("quantity input boundaries", () => {
  it("increments up to the maximum of 999 finished items", () => {
    expect(reducer({ count: 998 }, { type: "countUp" }).count).toBe(999);
    expect(reducer({ count: 999 }, { type: "countUp" }).count).toBe(999);
  });

  it("clamps direct quantity updates to the supported range", () => {
    expect(reducer({ count: 1 }, { type: "set", value: 0 }).count).toBe(1);
    expect(reducer({ count: 1 }, { type: "set", value: 1000 }).count).toBe(999);
  });

  it("does not decrement below one finished item", () => {
    expect(reducer({ count: 1 }, { type: "countDown" }).count).toBe(1);
  });
});
