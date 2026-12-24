import { ReactNode } from "react";

import { AppText } from "@/components/ui/app-text";
import { StepProgress } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useT } from "@/i18n";

const TOTAL_STEPS = 3;

/** Shared frame for the new-case form (CL-07 to CL-09). */
export function CaseStep({
  step,
  children,
  footer,
}: {
  step: number;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const t = useT();
  return (
    <Screen
      header={
        <BackHeader
          right={
            <AppText size="small" tone="muted" numberOfLines={1}>
              {t.family.stepOf(step, TOTAL_STEPS)}
            </AppText>
          }
        />
      }
      footer={footer}
    >
      <StepProgress current={step} total={TOTAL_STEPS} />
      {children}
    </Screen>
  );
}
