import { describe, expect, it } from "vitest";
import { parseQuantity, reducer } from "./quantity";

describe("quantity input boundaries", () => {
  it("increments up to the maximum of 999 finished items", () => {
    expect(reducer({ count: 998 }, { type: "countUp" }).count).toBe(999);
    expect(reducer({ count: 999 }, { type: "countUp" }).count).toBe(999);
  });

  it("rejects out-of-range direct updates without mutating committed state", () => {
    const current = { count: 5 };
    for (const value of [0, 1000, "0", "1000", "", "  ", "abc", "1.5", "1e2", 1.5, Number.NaN, Infinity]) {
      expect(reducer(current, { type: "set", value })).toBe(current);
    }
  });

  it("accepts integer strings and numbers in the supported range", () => {
    expect(parseQuantity("1")).toBe(1);
    expect(parseQuantity("999")).toBe(999);
    expect(parseQuantity(" 42 ")).toBe(42);
    expect(parseQuantity(234)).toBe(234);
    expect(reducer({ count: 5 }, { type: "set", value: "42" }).count).toBe(42);
  });

  it("does not decrement below one finished item", () => {
    const current = { count: 1 };
    expect(reducer(current, { type: "countDown" })).toBe(current);
  });
});
