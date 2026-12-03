import { Stack } from "@/lib";
import type { Node } from "@/types/materialTree";

/** Computes BOM quantities without mutating the node graph. */
export const calcQuantity = (nodes: Node[], request: number): Node[] => {
	const parents = new Stack<Node>();

	return nodes.map((node) => {
		if (node.data.nodeType === "root") {
			// request is the desired number of finished items, not craft rounds.
			const quantity = request;

			const newNode: Node = {
				...node,
				data: {
					...node.data,
					quantity: quantity,
				},
			};
			// 親がないので自身をstackする
			parents.push(newNode);
			return newNode;
		}

		// Nodes are stored in depth-first order. Unwind all completed branches
		// before resolving the parent, including when returning to a grandparent.
		while (true) {
			const ancestor = parents.peek();
			if (!ancestor || ancestor.data.depth.x < node.data.depth.x) {
				break;
			}
			parents.pop();
		}

		const parent = parents.peek();
		if (parent === undefined) {
			throw new Error("Unexpected BOM tree: no parent for node");
		}

		// 必要な素材数の算出
		const unit = Math.ceil(parent.data.quantity / parent.data.pieces);
		const quantity = unit * node.data.unit;

		if (node.data.nodeType === "leaf") {
			// leafの時の処理
			const newNode: Node = {
				...node,
				data: {
					...node.data,
					quantity: quantity,
				},
			};
			return newNode;
		}

		// internalの時の処理
		const newNode: Node = {
			...node,
			data: {
				...node.data,
				quantity: quantity,
			},
		};

		// 中間素材なので次のループで親となるようにstackする
		parents.push(newNode);
		return newNode;
	});
};

