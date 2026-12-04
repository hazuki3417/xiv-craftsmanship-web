"use client";

import {
  ActionIcon,
  Button,
  Checkbox,
  createTheme,
  Group,
  NumberInput,
  Paper,
  SegmentedControl,
  Select,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";

export const theme = createTheme({
  components: {
    ActionIcon: ActionIcon.extend({ defaultProps: { size: "sm" } }),
    Button: Button.extend({ defaultProps: { size: "xs" } }),
    Checkbox: Checkbox.extend({ defaultProps: { size: "xs" } }),
    Group: Group.extend({ defaultProps: { gap: "sm" } }),
    NumberInput: NumberInput.extend({ defaultProps: { size: "xs" } }),
    Paper: Paper.extend({ defaultProps: { withBorder: true, p: "sm" } }),
    SegmentedControl: SegmentedControl.extend({ defaultProps: { size: "xs" } }),
    Select: Select.extend({ defaultProps: { size: "xs" } }),
    Stack: Stack.extend({ defaultProps: { gap: "sm" } }),
    Text: Text.extend({ defaultProps: { size: "sm" } }),
    TextInput: TextInput.extend({ defaultProps: { size: "xs" } }),
  },
});
