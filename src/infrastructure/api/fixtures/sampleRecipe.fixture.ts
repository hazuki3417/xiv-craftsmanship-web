/**
 * Test-only fixture for the future API contract. Never imported by production code.
 */
export const sampleRecipe = {
  recipeId: "recipe-root",
  itemId: "finished-item",
  job: "Craft",
  itemName: "Finished Item",
  craftLevel: 42,
  pieces: 2,
  materials: [
    {
      itemId: "crafted-part",
      itemName: "Crafted Part",
      quantity: 3,
      type: "material",
      isCraftable: true,
      isCrystal: false,
      recipes: [
        {
          recipeId: "recipe-part",
          itemId: "crafted-part",
          job: "Craft",
          itemName: "Crafted Part",
          craftLevel: 20,
          pieces: 3,
          materials: [
            {
              itemId: "raw-part",
              itemName: "Raw Part",
              quantity: 2,
              type: "material",
              isCraftable: false,
              isCrystal: false,
              recipes: [],
            },
          ],
        },
      ],
    },
    {
      itemId: "fire-crystal",
      itemName: "Fire Crystal",
      quantity: 4,
      type: "crystal",
      isCraftable: false,
      isCrystal: true,
      recipes: [],
    },
  ],
} as const;
