"use client"

import {
  ActionIcon,
  AppShell,
  Group,
  Text,
  useComputedColorScheme,
  useMantineColorScheme,
} from "@mantine/core"
import { IconMoon, IconSun } from "@tabler/icons-react"

export function ApplicationHeader() {
  const { setColorScheme } = useMantineColorScheme()
  const colorScheme = useComputedColorScheme("light", {
    getInitialValueInEffect: true,
  })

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
          aria-label={
            colorScheme === "dark"
              ? "ライトモードに切り替える"
              : "ダークモードに切り替える"
          }
          onClick={() =>
            setColorScheme(colorScheme === "dark" ? "light" : "dark")
          }
        >
          {colorScheme === "dark" ? (
            <IconSun size={18} />
          ) : (
            <IconMoon size={18} />
          )}
        </ActionIcon>
      </Group>
    </AppShell.Header>
  )
}
