"use client";

import { Stepper } from "@mantine/core";
import styles from "./workflowStepper.module.css";

const steps = [
  { value: "planning", label: "計画" },
  { value: "materials", label: "調達" },
  { value: "crafting", label: "製作" },
] as const;
export type WorkspaceScreen = typeof steps[number]["value"];

export function WorkflowStepper({ screen, onChange }: {
  readonly screen: WorkspaceScreen;
  readonly onChange?: (screen: WorkspaceScreen) => void;
}) {
  const active = steps.findIndex(step => step.value === screen);
  return (
    <nav aria-label="画面を選択" className={styles.navigation}>
      <Stepper active={active} onStepClick={index => {
        const step = steps[index];
        if (step) onChange?.(step.value);
      }} allowNextStepsSelect size="xs" iconSize={24} classNames={{
        steps: styles.steps, step: styles.step, stepIcon: styles.icon,
        stepLabel: styles.label, stepBody: styles.body, separator: styles.separator, content: styles.content,
      }}>
        {steps.map((step, index) => (
          <Stepper.Step key={step.value} label={step.label}
            icon={index + 1} completedIcon={index + 1}
            aria-label={step.label} aria-current={screen === step.value ? "step" : undefined}
            disabled={!onChange && screen !== step.value}
          />
        ))}
      </Stepper>
    </nav>
  );
}
