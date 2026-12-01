import type { NodeDataType } from "@/hooks/useMaterialTree"
import type { RecipeData } from "@/app/_component/MaterialManagerProvider/MaterialManagerProvider.context"

/** Keep BOM occurrences separate for per-path rounding; omit finished-product roots. */
export const getCraftMaterialNodes = (
  recipes: readonly RecipeData[],
): NodeDataType[] =>
  recipes.flatMap((recipe) =>
    recipe.value.nodes
      .filter((node) => node.data.nodeType !== "root")
      .map((node) => node.data)
  )
