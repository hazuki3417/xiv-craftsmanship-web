"use client"

import {
  ActionIcon,
  AppShell,
  Box,
  Group,
  Text,
  useMantineColorScheme,
  VisuallyHidden,
} from "@mantine/core"
import { IconMoon, IconSun } from "@tabler/icons-react"

export function ApplicationHeader() {
  const { toggleColorScheme } = useMantineColorScheme()

  return (
    <AppShell.Header>
      <Group h="100%" px="md" justify="space-between" wrap="nowrap">
        <Text component="h1" fw={750} size="lg">
          XIV Craftsmanship
        </Text>
        <ActionIcon
          variant="subtle"
          color="gray"
          size="md"
          onClick={toggleColorScheme}
        >
          <Box
            component={IconMoon}
            width={18}
            height={18}
            darkHidden
            aria-hidden="true"
          />
          <Box
            component={IconSun}
            width={18}
            height={18}
            lightHidden
            aria-hidden="true"
          />
          <VisuallyHidden darkHidden>ダークモードに切り替える</VisuallyHidden>
          <VisuallyHidden lightHidden>ライトモードに切り替える</VisuallyHidden>
        </ActionIcon>
      </Group>
    </AppShell.Header>
  )
}
