import { useCallback } from "react";
import { useNodesState, useEdgesState } from "@xyflow/react";
import type { Node, Edge, MaterialTreeState } from "@/types/materialTree";
import { calcQuantity } from "@/functions/calcQuantity";

export type { Node, Edge, NodeType, NodeDataType, MaterialTreeState } from "@/types/materialTree";
export { calcQuantity } from "@/functions/calcQuantity";

export interface UseMaterialTree {
	nodes: Node[];
	edges: Edge[];
	setTree: (nodes: Node[], edges: Edge[]) => void;
	setQuantity: (quantity: number) => void;
}

export const useMaterialTree = (value: MaterialTreeState): UseMaterialTree => {
	const [nodes, setNodes] = useNodesState<Node>(value.nodes);
	const [edges, setEdges] = useEdgesState<Edge>(value.edges);

	const setTree = useCallback((nodes: Node[], edges: Edge[]) => {
		setNodes(nodes);
		setEdges(edges);
	}, [setNodes, setEdges]);

	const setQuantity = useCallback((quantity: number) => {
		setNodes((prev) => calcQuantity(prev, quantity));
	}, [setNodes]);

	return {
		nodes: nodes,
		edges: edges,
		setTree,
		setQuantity,
	};
};

export const defaultMaterialTreeState: MaterialTreeState = {
	nodes: [],
	edges: [],
};
