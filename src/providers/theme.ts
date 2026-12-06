"use client";

import {
  ActionIcon,
  Button,
  Checkbox,
  Combobox,
  createTheme,
  Group,
  Menu,
  NavLink,
  NumberInput,
  Paper,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
  Tree,
} from "@mantine/core";

// Interactive item backgrounds share the same radius, including active NavLinks.
const itemRadius = { borderRadius: "var(--mantine-radius-default)" };

export const theme = createTheme({
  components: {
    ActionIcon: ActionIcon.extend({ defaultProps: { size: "sm" } }),
    Button: Button.extend({ defaultProps: { size: "xs" } }),
    Checkbox: Checkbox.extend({ defaultProps: { size: "xs" } }),
    Combobox: Combobox.extend({ styles: { option: itemRadius } }),
    Group: Group.extend({ defaultProps: { gap: "sm" } }),
    Menu: Menu.extend({ styles: { item: itemRadius } }),
    NavLink: NavLink.extend({ styles: { root: itemRadius } }),
    NumberInput: NumberInput.extend({ defaultProps: { size: "xs" } }),
    Paper: Paper.extend({ defaultProps: { withBorder: true, p: "sm" } }),
    SegmentedControl: SegmentedControl.extend({ defaultProps: { size: "xs" } }),
    Stack: Stack.extend({ defaultProps: { gap: "sm" } }),
    Text: Text.extend({ defaultProps: { size: "sm" } }),
    TextInput: TextInput.extend({ defaultProps: { size: "xs" } }),
    Tree: Tree.extend({ styles: { label: itemRadius } }),
  },
});
