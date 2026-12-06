"use client";

import { CloseButton, TextInput } from "@mantine/core";
import { IconSearch } from "@tabler/icons-react";
import type { MaterialListView } from "../materialListView";

interface Props {
  readonly view: MaterialListView;
  readonly disabled: boolean;
  readonly onChange: (view: MaterialListView) => void;
}

export function MaterialListControls({ view, disabled, onChange }: Props) {
  return <TextInput disabled={disabled} aria-label="素材名検索" placeholder="アイテム名で検索" leftSection={<IconSearch size={14} aria-hidden />}
    rightSection={view.query ? <CloseButton disabled={disabled} size="xs" aria-label="検索をクリア" onClick={() => onChange({ ...view, query: "" })} /> : null}
    value={view.query} onChange={event => onChange({ ...view, query: event.currentTarget.value })} />;
}
