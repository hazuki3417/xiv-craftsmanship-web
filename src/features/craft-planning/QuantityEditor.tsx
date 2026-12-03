"use client";

import { useEffect, useState } from "react";
import { NumberInput, Text } from "@mantine/core";
import { validFinishedQuantity } from "@/domain/planning/model";

export interface QuantityEditorProps {
  readonly quantity: number;
  readonly onCommit: (quantity: number) => void;
}

/** Invalid drafts never become committed quantities; blur restores the last valid value. */
export function QuantityEditor({ quantity, onCommit }: QuantityEditorProps) {
  const [draft, setDraft] = useState<string | number>(quantity);
  useEffect(() => setDraft(quantity), [quantity]);
  const numeric = typeof draft === "number" ? draft : Number(draft);
  const valid = validFinishedQuantity(numeric) && String(draft).trim() !== "";
  const commit = () => {
    if (valid) onCommit(numeric);
    else setDraft(quantity);
  };
  return (
    <div>
      <NumberInput
        label="希望数量"
        value={draft}
        onChange={setDraft}
        min={1}
        max={999}
        step={1}
        clampBehavior="none"
        allowDecimal={false}
        allowNegative={false}
        error={!valid ? "1〜999の整数を入力してください" : undefined}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.currentTarget.blur();
          }
          if (event.key === "Escape") {
            setDraft(quantity);
            event.currentTarget.blur();
          }
        }}
        aria-label="完成品の希望数量"
      />
      <Text size="xs" c="dimmed" mt="xs">
        入力確定時に製作回数を再計算します。
      </Text>
    </div>
  );
}
