"use client"

import { Stepper } from "@mantine/core"
import { IconClipboardList, IconPackage, IconHammer } from "@tabler/icons-react"
import styles from "./workflowStepper.module.css"

const steps = [
  { value: "planning", label: "計画", Icon: IconClipboardList },
  { value: "materials", label: "調達", Icon: IconPackage },
  { value: "crafting", label: "製作", Icon: IconHammer },
] as const
export type WorkspaceScreen = (typeof steps)[number]["value"]

export function WorkflowStepper({
  screen,
  onChange,
}: {
  readonly screen: WorkspaceScreen
  readonly onChange?: (screen: WorkspaceScreen) => void
}) {
  const active = steps.findIndex((step) => step.value === screen)
  return (
    <nav aria-label="画面を選択" className={styles.navigation}>
      <Stepper
        active={active}
        onStepClick={(index) => {
          const step = steps[index]
          if (step) onChange?.(step.value)
        }}
        allowNextStepsSelect
        size="xs"
        iconSize={24}
        classNames={{
          steps: styles.steps,
          step: styles.step,
          stepIcon: styles.icon,
          stepLabel: styles.label,
          stepBody: styles.body,
          separator: styles.separator,
          content: styles.content,
        }}
      >
        {steps.map((step) => (
          <Stepper.Step
            key={step.value}
            label={step.label}
            icon={<step.Icon size={18} aria-hidden />}
            completedIcon={<step.Icon size={18} aria-hidden />}
            aria-label={step.label}
            aria-current={screen === step.value ? "step" : undefined}
            disabled={!onChange && screen !== step.value}
          />
        ))}
      </Stepper>
    </nav>
  )
}
