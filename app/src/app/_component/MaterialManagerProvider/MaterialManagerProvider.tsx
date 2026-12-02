import type { FC, ReactNode } from "react"
import { useCraftList } from "@/hooks/useCraftList"
import { MaterialManagerContext } from "./MaterialManagerProvider.context"

export type MaterialManagerProviderProps = {
  children: ReactNode
}

/**
 * UI-facing provider. Mutations and aggregation live in useCraftList and
 * the pure craft-list functions, rather than inside the component.
 */
export const MaterialManagerProvider: FC<MaterialManagerProviderProps> = ({
  children,
}) => {
  const { recipes, add, remove, fetch, dispatch, aggregate, clear } = useCraftList()

  return (
    <MaterialManagerContext.Provider
      value={{
        value: { recipes },
        action: { add, remove, fetch, dispatch, aggregate, clear },
      }}
    >
      {children}
    </MaterialManagerContext.Provider>
  )
}
MaterialManagerProvider.displayName = "component/MaterialManagerProvider"
