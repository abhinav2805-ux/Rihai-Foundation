import { FactRow } from "@/components/team/fact-row";
import { statusLabel } from "@/components/team/labels";
import { AppText } from "@/components/ui/app-text";
import { SectionLabel } from "@/components/ui/display";
import { useSession } from "@/context/session";
import { useT } from "@/i18n";
import type { TeamCaseDetail } from "@/types/team";

export function CaseFacts({ info }: { info: TeamCaseDetail["caseInfo"] }) {
  const t = useT();
  const { language } = useSession();
  const custody = info.inCustody === true ? t.team.custodyYes : info.inCustody === false ? t.team.custodyNo : null;

  return (
    <>
      <AppText size="title" accessibilityRole="header">
        {info.caseId}
      </AppText>
      <AppText size="small" tone="secondary">
        {statusLabel(t, info.status)}
      </AppText>
      <SectionLabel>{t.team.personContact}</SectionLabel>
      <FactRow label={t.team.clientName} value={info.clientName} />
      <FactRow label={t.team.clientPhone} value={info.clientPhone} />
      <FactRow label={t.family.personConcerned} value={info.personConcerned} />
      <FactRow label={t.team.relation} value={info.relation} />
      <FactRow label={t.team.custody} value={custody} />
      <FactRow label={t.team.jail} value={info.jailName} />
      <FactRow label={t.team.guardian} value={info.guardianName} />
      <FactRow label={t.team.alternatePhone} value={info.alternatePhone} />
      <SectionLabel>{t.team.matter}</SectionLabel>
      <FactRow label={t.team.caseType} value={language === "hi" ? info.caseTypeNameHi : info.caseTypeName} />
      <FactRow label={t.family.district} value={`${info.district}, ${info.state}`} />
      <FactRow label={t.family.policeStation} value={info.policeStation} />
      <FactRow label={t.family.firNumber} value={info.firNumber} />
      <FactRow label={t.family.sections} value={info.sections} />
      <FactRow label={t.team.description} value={info.description} />
    </>
  );
}
