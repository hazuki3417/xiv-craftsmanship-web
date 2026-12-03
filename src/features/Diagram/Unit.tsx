import { Group } from "@mantine/core";
import { ClipBoardCopyInput } from "@/ui";

export const Unit = ({ unit }: { unit: string }) => (
  <Group gap="8px">
    unit:
    <ClipBoardCopyInput size="xs" value={unit} style={{ width: "7ch" }} />
  </Group>
);
