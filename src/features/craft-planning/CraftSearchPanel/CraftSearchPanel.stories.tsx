import { Box } from "@mantine/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { CraftSearchPanel } from "./CraftSearchPanel";

const candidates = [
  { recipeId: "1", name: "コバルトインゴット", job: "鍛冶師", craftLevel: 42 },
  { recipeId: "2", name: "コバルトインゴット", job: "甲冑師", craftLevel: 42 },
  { recipeId: "3", name: "コバルト・非常に長い名前の製作品を確認するための装備", job: "甲冑師", craftLevel: 50 },
];
const meta = {
  title: "Features/CraftPlanning/CraftSearchPanel",
  component: CraftSearchPanel,
  decorators: [(Story) => <Box maw={340}><Story /></Box>],
  args: { search: async (name) => candidates.filter((item) => item.name.includes(name)), onSelect: fn() },
} satisfies Meta<typeof CraftSearchPanel>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { tags: ["visual", "vrt"] };

const typeQuery = async (canvasElement: HTMLElement) => {
  await userEvent.type(within(canvasElement).getByRole("textbox", { name: "アイテム名" }), "コバルト");
};

export const Results: Story = {
  tags: ["visual", "vrt"],
  play: async ({ canvasElement }) => {
    await typeQuery(canvasElement);
    await expect(await within(canvasElement.ownerDocument.body).findByText("鍛冶師 · Lv. 42")).toBeVisible();
  },
};
export const Loading: Story = {
  tags: ["visual", "vrt"],
  args: { search: () => new Promise(() => {}) },
  play: async ({ canvasElement }) => {
    await typeQuery(canvasElement);
    await expect(await within(canvasElement.ownerDocument.body).findByText("検索中...")).toBeVisible();
  },
};
export const Empty: Story = {
  tags: ["visual", "vrt"],
  args: { search: async () => [] },
  play: async ({ canvasElement }) => {
    await typeQuery(canvasElement);
    await expect(await within(canvasElement.ownerDocument.body).findByText("該当する製作品がありません")).toBeVisible();
  },
};
export const Error: Story = {
  tags: ["visual", "vrt"],
  args: { search: async () => { throw new globalThis.Error("request failed"); } },
  play: async ({ canvasElement }) => {
    await typeQuery(canvasElement);
    await expect(await within(canvasElement.ownerDocument.body).findByText("検索に失敗しました")).toBeVisible();
  },
};
export const SelectionAndReopen: Story = {
  tags: ["interaction"],
  args: { search: fn(async () => candidates), onSelect: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await typeQuery(canvasElement);
    await userEvent.click(await body.findByText("鍛冶師 · Lv. 42"));
    await expect(args.onSelect).toHaveBeenCalledWith("1");
    const input = canvas.getByRole("textbox", { name: "アイテム名" });
    await expect(input).toHaveValue("コバルト");
    await userEvent.click(input);
    await expect(await body.findByText("鍛冶師 · Lv. 42")).toBeVisible();
    await expect(args.search).toHaveBeenCalledTimes(1);
    await userEvent.click(canvas.getByRole("button", { name: "検索をクリア" }));
    await expect(input).toHaveValue("");
    await expect(body.queryByText("鍛冶師 · Lv. 42")).not.toBeVisible();
  },
};
