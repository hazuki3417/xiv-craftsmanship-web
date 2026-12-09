import { describe, expect, it } from "vitest"
import {
  classifyMaterial,
  InvalidMaterialClassificationError,
} from "./classify"

describe("classifyMaterial", () => {
  const leaf = {
    itemId: "raw",
    usage: "material" as const,
    isCraftable: false,
    isCrystal: false,
    recipes: [],
  }
  it("classifies intrinsic categories", () => {
    expect(classifyMaterial(leaf)).toBe("leaf")
    expect(
      classifyMaterial({
        ...leaf,
        itemId: "crystal",
        usage: "crystal",
        isCrystal: true,
      }),
    ).toBe("crystal")
    expect(
      classifyMaterial({ ...leaf, isCraftable: true, recipes: [{} as never] }),
    ).toBe("intermediate")
  })
  it("rejects conflicting flags or candidate counts", () => {
    expect(() => classifyMaterial({ ...leaf, isCraftable: true })).toThrow(
      InvalidMaterialClassificationError,
    )
    expect(() => classifyMaterial({ ...leaf, usage: "crystal" })).toThrow(
      InvalidMaterialClassificationError,
    )
    expect(() =>
      classifyMaterial({ ...leaf, isCrystal: true, isCraftable: true }),
    ).toThrow(InvalidMaterialClassificationError)
  })
})
