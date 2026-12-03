import type { NodeDataType } from "@/types/materialTree";
import type { SortState } from "@/reducers/toggle-sort";
import { aggregate, sorting } from "@/functions/material";
import { node } from "@/functions/node";

export type MaterialKind = "crystal" | "internal" | "leaf" | "all";

const filters = {
  crystal: node.filter.crystal,
  internal: node.filter.internal,
  leaf: node.filter.leaf,
};

/** Filters material occurrences, totals identical items, and sorts the result. */
export const prepareMaterialItems = (
  items: readonly NodeDataType[],
  kind: MaterialKind,
  sort: SortState<"name" | "quantity">,
): NodeDataType[] => {
  const filtered = kind === "all"
    ? [...items]
    : items.filter(filters[kind]);
  return sorting(aggregate(filtered), sort);
};
