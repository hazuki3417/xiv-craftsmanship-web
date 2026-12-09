/** Synthetic data, not authoritative FFXIV recipes. The same catalog serves search and detail. */
import type { CraftSearchResult, Material, Recipe } from "@/openapi/client"

export type MockRecipe = Readonly<Omit<Recipe, "materials">> & {
  readonly materials: readonly MockMaterial[]
}
export type MockMaterial = Readonly<Omit<Material, "recipes">> & {
  readonly recipes: readonly MockRecipe[]
}
const itemId = (n: number) => `i${String(n).padStart(10, "0")}`
const recipeId = (n: number) => `r${String(n).padStart(10, "0")}`
const raw = (
  id: number,
  itemName: string,
  quantity: number,
  crystal = false,
): MockMaterial => ({
  itemId: itemId(id),
  itemName,
  quantity,
  type: crystal ? "crystal" : "material",
  isCraftable: false,
  isCrystal: crystal,
  recipes: [],
})
const recipe = (
  id: number,
  item: number,
  itemName: string,
  job: string,
  craftLevel: number,
  pieces: number,
  materials: readonly MockMaterial[],
): MockRecipe => ({
  recipeId: recipeId(id),
  itemId: itemId(item),
  itemName,
  job,
  craftLevel,
  pieces,
  materials,
})
const intermediate = (
  quantity: number,
  first: MockRecipe,
  ...alternatives: MockRecipe[]
): MockMaterial => ({
  itemId: first.itemId,
  itemName: first.itemName,
  quantity,
  type: "material",
  isCraftable: true,
  isCrystal: false,
  recipes: [first, ...alternatives],
})
const ore = raw(1, "コバルト鉱", 3)
const iron = raw(2, "鉄鉱", 1)
const hide = raw(3, "ボアの粗皮", 2)
const fire = raw(4, "ファイアシャード", 4, true)
const earth = raw(5, "アースシャード", 3, true)
const ingotA = recipe(1, 10, "コバルトインゴット", "鍛冶師", 42, 3, [ore, fire])
const ingotB = recipe(2, 10, "コバルトインゴット", "甲冑師", 42, 2, [
  ore,
  iron,
  fire,
])
const leather = recipe(3, 11, "ボアレザー", "革細工師", 33, 2, [hide, earth])
const plate = recipe(4, 12, "コバルトプレート", "甲冑師", 43, 2, [
  intermediate(2, ingotA, ingotB),
  fire,
])
const armor = recipe(5, 20, "コバルトキュイラス", "甲冑師", 45, 1, [
  intermediate(3, plate),
  intermediate(2, ingotA, ingotB),
  intermediate(2, leather),
  fire,
])
const gloves = recipe(6, 21, "コバルトガントレット", "甲冑師", 44, 1, [
  intermediate(2, ingotA, ingotB),
  intermediate(1, leather),
  fire,
])
const tool = recipe(7, 22, "コバルトハンマー", "鍛冶師", 46, 1, [
  intermediate(3, ingotA, ingotB),
  intermediate(1, leather),
  fire,
])
const many = Array.from({ length: 55 }, (_, i) =>
  recipe(
    100 + i,
    100 + i,
    `検証用製作品 ${String(i + 1).padStart(2, "0")}`,
    i % 2 ? "甲冑師" : "鍛冶師",
    40 + (i % 5),
    1,
    [intermediate(1, ingotA, ingotB), fire],
  ),
)
// Deliberately independent boundary catalog: all material coefficients remain within the API contract.
const boundaryJobs = [
  "木工師",
  "鍛冶師",
  "甲冑師",
  "彫金師",
  "革細工師",
  "裁縫師",
  "錬金術師",
  "調理師",
]
const longLeaf = raw(
  500,
  "境界素材・非常に長い名称を持つ高品質な強化用複合合金の原料アイテム",
  999,
)
const longPart = recipe(
  500,
  501,
  "境界中間素材・非常に長い名称を持つ高品質な強化用複合合金インゴット",
  "鍛冶師",
  90,
  3,
  [longLeaf, fire],
)
const longProduct = recipe(
  501,
  502,
  "境界長名称・ディープゴールド・ディフェンダー用強化型チェストピース特別仕様",
  "甲冑師",
  100,
  1,
  [intermediate(999, longPart), earth],
)
const bulkParts = Array.from({ length: 80 }, (_, index) =>
  recipe(
    600 + index,
    600 + index,
    `境界大量中間素材 ${String(index + 1).padStart(2, "0")}`,
    boundaryJobs[index % boundaryJobs.length],
    40 + (index % 61),
    3,
    [
      raw(
        800 + index,
        `境界大量末端素材 ${String(index + 1).padStart(2, "0")}`,
        999,
      ),
      fire,
    ],
  ),
)
const bulkProduct = recipe(
  700,
  700,
  "境界大量素材・複合製作品",
  "甲冑師",
  100,
  1,
  bulkParts.map((part) => intermediate(999, part)),
)
const deepParts: MockRecipe[] = []
let previous = recipe(900, 900, "境界深層中間素材 01", "錬金術師", 50, 1, [
  longLeaf,
])
deepParts.push(previous)
for (let depth = 2; depth <= 10; depth++) {
  previous = recipe(
    899 + depth,
    899 + depth,
    `境界深層中間素材 ${String(depth).padStart(2, "0")}`,
    boundaryJobs[depth % boundaryJobs.length],
    50 + depth,
    1,
    [intermediate(1, previous)],
  )
  deepParts.push(previous)
}
const deepProduct = recipe(910, 910, "境界深層BOM・製作品", "彫金師", 100, 1, [
  intermediate(1, previous),
])
export const boundaryProducts = [longProduct, bulkProduct, deepProduct] as const
export const boundaryBulkParts = bulkParts
export const mockCatalog: readonly MockRecipe[] = [
  ingotA,
  ingotB,
  leather,
  plate,
  armor,
  gloves,
  tool,
  ...many,
  longPart,
  ...boundaryProducts,
  ...bulkParts,
  ...deepParts,
]
export function findMockRecipe(id: string): MockRecipe | undefined {
  return mockCatalog.find((row) => row.recipeId === id)
}
// PostgreSQL UTF-8 COLLATE "C" compares encoded bytes, not locale weights.
export function compareCatalogNames(a: string, b: string): number {
  const encoder = new TextEncoder()
  const left = encoder.encode(a)
  const right = encoder.encode(b)
  for (let i = 0; i < Math.min(left.length, right.length); i++) {
    if (left[i] !== right[i]) return left[i] - right[i]
  }
  return left.length - right.length
}
const jobOrder = [
  "木工師",
  "鍛冶師",
  "甲冑師",
  "彫金師",
  "革細工師",
  "裁縫師",
  "錬金術師",
  "調理師",
]
const jobRank = (job: string) => {
  const index = jobOrder.indexOf(job === "皮細工師" ? "革細工師" : job)
  return index < 0 ? jobOrder.length : index
}
const rank = (name: string, query: string) =>
  name === query ? 0 : name.startsWith(query) ? 1 : 2
export function searchMockCatalog(input: string): CraftSearchResult {
  const query = input.trim()
  const matches = mockCatalog
    .filter((row) => query !== "" && row.itemName.includes(query))
    .sort(
      (a, b) =>
        rank(a.itemName, query) - rank(b.itemName, query) ||
        compareCatalogNames(a.itemName, b.itemName) ||
        a.craftLevel - b.craftLevel ||
        jobRank(a.job) - jobRank(b.job) ||
        (a.recipeId < b.recipeId ? -1 : a.recipeId > b.recipeId ? 1 : 0),
    )
  return {
    items: matches.slice(0, 50).map((row) => ({
      recipeId: row.recipeId,
      itemId: row.itemId,
      name: row.itemName,
      job: row.job,
      craftLevel: row.craftLevel,
      pieces: row.pieces,
      itemLevel: null,
    })),
    hasMore: matches.length > 50,
  }
}
