/**
 * Explicitly future-contract-compliant fixture. Never use as a silent
 * fallback for an incomplete real API response.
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
