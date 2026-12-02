import { Box, Group, Stack } from "@mantine/core";
import { Unit } from "./Unit";
import { Quantity } from "./Quantity";
import { ClipBoardCopyInput } from "@/ui";

export type ItemNodeProps = {
	name: string;
	unit: string;
	quantity: string;
};

export const ItemNode = (props: ItemNodeProps) => {
	const { name, unit, quantity } = props;

	// 7ch: 3桁の数字の表示幅
	return (
		<Box
			maw={500}
			mx="auto"
			style={{
				padding: 6,
				border: "1px solid #aaa",
				borderRadius: 5,
				position: "relative",
			}}
		>
			<Stack gap={"4px"}>
				<ClipBoardCopyInput value={name} />
				<Group gap={"xs"}>
					<Unit unit={unit} />
					<Quantity quantity={quantity} />
				</Group>
			</Stack>
		</Box>
	);
};
