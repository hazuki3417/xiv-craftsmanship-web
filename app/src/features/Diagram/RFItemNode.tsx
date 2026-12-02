import { memo } from "react";
import type { NodeProps } from "@xyflow/react";
import type { Node } from "@/hooks";
import { ItemNode } from "./ItemNode";
import type { ItemNodeProps } from "./ItemNode";
import { LeftHandle } from "./LeftHandle";
import { RightHandle } from "./RightHandle";

const MemorizedItemNode = memo(ItemNode);

export type RFItemNodeProps = NodeProps<Node>;
export const RFItemNode = (props: RFItemNodeProps) => {
	const { nodeType, itemName, unit, quantity } = props.data;

	const item: ItemNodeProps = {
		name: itemName,
		unit: unit.toString(),
		quantity: quantity.toString(),
	};

	return (
		<>
			<MemorizedItemNode {...item} />
			{nodeType !== "root" ? <LeftHandle /> : null}
			{nodeType !== "leaf" ? <RightHandle /> : null}
		</>
	);
};
RFItemNode.displayName = "features/Diagram/RFItemNode";
