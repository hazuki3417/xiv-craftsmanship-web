import { Group } from "@mantine/core";
import { ClipBoardCopyInput } from "@/ui";

export const Quantity = ({ quantity }: { quantity: string }) => (
  <Group gap="8px">
    total:
    <ClipBoardCopyInput size="xs" value={quantity} style={{ width: "7ch" }} />
  </Group>
);
