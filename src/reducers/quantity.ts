export type QuantityState = {
  count: number;
};

export type QuantityAction =
  | { type: "set"; value: string | number }
  | { type: "countUp" }
  | { type: "countDown" };

export const MIN_QUANTITY = 1;
export const MAX_QUANTITY = 999;

/**
 * Validate an explicitly entered number of finished items.
 * Invalid or incomplete drafts must not change committed quantity or BOM.
 */
export const parseQuantity = (value: string | number): number | null => {
  if (typeof value === "string") {
    const draft = value.trim();
    if (!/^\d+$/.test(draft)) return null;
    const parsed = Number(draft);
    return Number.isSafeInteger(parsed) &&
      parsed >= MIN_QUANTITY &&
      parsed <= MAX_QUANTITY
      ? parsed
      : null;
  }

  return Number.isSafeInteger(value) &&
    value >= MIN_QUANTITY &&
    value <= MAX_QUANTITY
    ? value
    : null;
};

export const reducer = (
  state: QuantityState,
  action: QuantityAction,
): QuantityState => {
  switch (action.type) {
    case "set": {
      const count = parseQuantity(action.value);
      return count === null || count === state.count ? state : { count };
    }
    case "countUp": {
      const count = Math.min(MAX_QUANTITY, state.count + 1);
      return count === state.count ? state : { count };
    }
    case "countDown": {
      const count = Math.max(MIN_QUANTITY, state.count - 1);
      return count === state.count ? state : { count };
    }
  }
};

export const defaultState: QuantityState = {
  count: MIN_QUANTITY,
};
