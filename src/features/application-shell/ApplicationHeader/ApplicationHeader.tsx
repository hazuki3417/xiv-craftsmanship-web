"use client"

import {
  ActionIcon,
  AppShell,
  Group,
  Text,
  useMantineColorScheme,
} from "@mantine/core"
import { IconMoon, IconSun } from "@tabler/icons-react"

export function ApplicationHeader() {
  const { setColorScheme } = useMantineColorScheme()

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
          darkHidden
          aria-label="ダークモードに切り替える"
          onClick={() => setColorScheme("dark")}
        >
          <IconMoon size={18} />
        </ActionIcon>
        <ActionIcon
          variant="subtle"
          color="gray"
          size="md"
          lightHidden
          aria-label="ライトモードに切り替える"
          onClick={() => setColorScheme("light")}
        >
          <IconSun size={18} />
        </ActionIcon>
      </Group>
    </AppShell.Header>
  )
}
