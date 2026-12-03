import { describe, expect, it } from "vitest";
import type { Craft, Recipe } from "@/openapi";
import { buildRecipeDiagram } from "./buildRecipeDiagram";

const craft: Craft = {
	recipeId: "recipe-1",
	itemId: "finished",
	name: "Finished item",
	pieces: 3,
	job: "鍛冶師",
	craftLevel: 1,
	itemLevel: 1,
};

const recipe: Recipe = {
	recipeId: "recipe-1",
	itemId: "finished",
	pieces: 3,
	job: "鍛冶師",
	materials: [
		{
			itemId: "material",
			itemName: "Material",
			quantity: 2,
			type: "material",
			recipes: [],
		},
	],
};

describe("buildRecipeDiagram", () => {
	it("creates a root and a child edge with a caller-supplied root ID", () => {
		const diagram = buildRecipeDiagram(craft, recipe, 1, "root-1");
		expect(diagram.nodes).toHaveLength(2);
		expect(diagram.edges).toHaveLength(1);
		expect(diagram.nodes[0].id).toBe("root-1");
		expect(diagram.nodes[0].data).toMatchObject({
			nodeType: "root",
			itemId: "finished",
			quantity: 1,
			pieces: 3,
		});
		expect(diagram.edges[0]).toMatchObject({
			source: "root-1",
			target: diagram.nodes[1].id,
		});
	});

	it("rounds each recipe occurrence from finished-item quantity", () => {
		const diagram = buildRecipeDiagram(craft, recipe, 5, "root-5");
		expect(diagram.nodes.map((node) => node.data.quantity)).toEqual([5, 4]);
	});

	it("does not modify the input craft or recipe data", () => {
		const initialMaterials = recipe.materials;
		buildRecipeDiagram(craft, recipe, 2, "root-2");
		expect(recipe.materials).toBe(initialMaterials);
		expect(recipe.materials[0].quantity).toBe(2);
		expect(craft.pieces).toBe(3);
	});
});
