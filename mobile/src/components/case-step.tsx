import { ReactNode } from "react";

import { AppText } from "@/components/ui/app-text";
import { StepProgress } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";

const TOTAL_STEPS = 5;

/** Shared frame for the new-case form (CL-07 to CL-09). */
export function CaseStep({ step, children }: { step: number; children: ReactNode }) {
  return (
    <Screen
      header={
        <BackHeader
          right={
            <AppText size="small" tone="muted">
              Step {step} of {TOTAL_STEPS}
            </AppText>
          }
        />
      }
    >
      <StepProgress current={step} total={TOTAL_STEPS} />
      {children}
    </Screen>
  );
}
