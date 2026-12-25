import { FactRow, listText, yesNo } from "@/components/team/fact-row";
import { useT } from "@/i18n";
import type { Messages } from "@/i18n";

function labelFor(t: Messages, key: string) {
  if (key === "barCouncilState") return t.advocate.barState;
  if (key === "enrollmentNo") return t.advocate.enrollment;
  if (key === "batchYear") return t.team.batchYear;
  if (key === "designation") return t.team.designation;
  if (key === "practiceAreas") return t.team.practiceAreas;
  if (key === "courts") return t.team.courts;
  if (key === "maxOpenCases") return t.team.maxOpenCases;
  if (key === "occupation") return t.team.occupation;
  if (key === "hoursPerWeek") return t.team.hoursPerWeek;
  if (key === "skills") return t.team.skills;
  if (key === "upiId") return t.team.upiId;
  if (key === "homeLat") return t.team.homeLat;
  if (key === "homeLng") return t.team.homeLng;
  if (key === "isDistrictHead") return t.team.isDistrictHead;
  if (key === "college") return t.intern.college;
  if (key === "course") return t.intern.course;
  if (key === "graduationYear") return t.team.graduationYear;
  return key;
}

export function MemberProfile({ profile }: { profile: Record<string, unknown> | null }) {
  const t = useT();
  if (!profile) return null;
  return (
    <>
      {Object.entries(profile).map(([key, value]) => {
        const text = typeof value === "boolean" ? yesNo(t.family.yes, t.family.no, value) : listText(value);
        return <FactRow key={key} label={labelFor(t, key)} value={text} />;
      })}
    </>
  );
}
