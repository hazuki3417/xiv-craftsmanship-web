import type { Node as ReactFlowNode, Edge as ReactFlowEdge } from "@xyflow/react";

export type NodeType = "root" | "internal" | "leaf";

export type NodeDataType = {
	nodeType: NodeType;
	itemType: string;
	itemId: string;
	itemName: string;
	pieces: number;
	unit: number;
	quantity: number;
	source: string;
	depth: { x: number; y: number };
};

export type Node = ReactFlowNode<NodeDataType>;
export type Edge = ReactFlowEdge;

export type MaterialTreeState = {
	nodes: Node[];
	edges: Edge[];
};
