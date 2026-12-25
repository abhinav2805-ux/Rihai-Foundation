import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";

import { confirmAction } from "@/components/team/confirm";
import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { ListRow, Notice, SectionLabel } from "@/components/ui/display";
import { CheckboxRow } from "@/components/ui/selection";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { listCaseTypes } from "@/services/cases";
import { assignTeamCase, listTeamMembers } from "@/services/team";
import type { TeamCaseDetail, TeamHolder, TeamMemberRow } from "@/types/team";

type Role = "volunteer" | "trainee" | "advocate";

function defaultShare(role: Role, sensitive: boolean) {
  return role === "volunteer" && !sensitive;
}

export function TeamAllotment({
  data,
  onSaved,
  onNeedSummary,
}: {
  data: TeamCaseDetail;
  onSaved: () => void;
  onNeedSummary: () => void;
}) {
  const t = useT();
  const [sensitive, setSensitive] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listCaseTypes()
      .then((types) => setSensitive(!!types.find((item) => item.code === data.caseInfo.caseType)?.isSensitive))
      .catch(() => {});
  }, [data.caseInfo.caseType]);

  const fail = useCallback((cause: unknown) => setError(errorText(t, cause)), [t]);

  return (
    <View>
      {notice ? <Notice icon="message-circle" text={notice} boxed /> : null}
      {error ? (
        <AppText size="small" tone="danger">
          {error}
        </AppText>
      ) : null}
      <RoleBlock
        role="volunteer"
        title={t.team.allotSathi}
        holder={data.holders.volunteer}
        data={data}
        sensitive={sensitive}
        onSaved={() => {
          setNotice(t.team.whatsappWaiting);
          onSaved();
        }}
        onError={fail}
      />
      <RoleBlock
        role="trainee"
        title={t.team.allotIntern}
        holder={data.holders.trainee}
        data={data}
        sensitive={sensitive}
        onNeedSummary={onNeedSummary}
        onSaved={() => {
          setNotice(t.team.whatsappWaiting);
          onSaved();
        }}
        onError={fail}
      />
      <RoleBlock
        role="advocate"
        title={t.team.allotAdvocate}
        holder={data.holders.advocate}
        data={data}
        sensitive={sensitive}
        onSaved={() => {
          setNotice(t.team.whatsappWaiting);
          onSaved();
        }}
        onError={fail}
      />
    </View>
  );
}

function RoleBlock({
  role,
  title,
  holder,
  data,
  sensitive,
  onSaved,
  onError,
  onNeedSummary,
}: {
  role: Role;
  title: string;
  holder: TeamHolder | null;
  data: TeamCaseDetail;
  sensitive: boolean;
  onSaved: () => void;
  onError: (cause: unknown) => void;
  onNeedSummary?: () => void;
}) {
  const t = useT();
  const { run, busy } = useSubmit();
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState<"district" | "state" | "all">("district");
  const [members, setMembers] = useState<TeamMemberRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [share, setShare] = useState(defaultShare(role, sensitive));
  const closed = data.caseInfo.status === "Closed" || data.caseInfo.status === "Declined";
  const needsSummary = role === "trainee" && !data.caseInfo.traineeSummary?.trim();

  useEffect(() => {
    setShare(defaultShare(role, sensitive));
  }, [role, sensitive]);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    listTeamMembers({
      role,
      approval: "approved",
      sort: "fewest_cases",
      limit: 50,
      state: scope === "all" ? undefined : data.caseInfo.state,
      district: scope === "district" ? data.caseInfo.district : undefined,
    })
      .then(setMembers)
      .catch(onError)
      .finally(() => setLoading(false));
  }, [data.caseInfo.district, data.caseInfo.state, onError, open, role, scope]);

  function send(body: Record<string, unknown>, title: string, message: string) {
    run(async () => {
      if (!(await confirmAction(title, message, t.team.confirm, t.common.cancel))) return;
      try {
        await assignTeamCase(data.caseInfo.id, body);
        setOpen(false);
        onSaved();
      } catch (cause) {
        onError(cause);
      }
    });
  }

  const idKey = role === "advocate" ? "advocateId" : role === "volunteer" ? "volunteerId" : "traineeId";

  return (
    <View className="mt-4 rounded-xl border border-line p-4">
      <SectionLabel>{title}</SectionLabel>
      {holder ? (
        <>
          <AppText weight="semibold">{holder.name}</AppText>
          <AppText size="small">{holder.phone}</AppText>
        </>
      ) : (
        <AppText size="small" tone="muted">
          {t.team.notAllotted}
        </AppText>
      )}
      {needsSummary ? (
        <>
          <AppText size="small" className="mt-2">
            {t.team.needSummary}
          </AppText>
          {onNeedSummary ? <TextButton label={t.team.goToSummary} onPress={onNeedSummary} /> : null}
        </>
      ) : null}
      {closed || needsSummary ? null : (
        <View className="mt-2 flex-row gap-3">
          <TextButton
            label={t.team.changeHolder}
            onPress={() => {
              setScope("district");
              setOpen(!open);
            }}
          />
          {holder ? (
            <TextButton
              label={t.team.removeHolder}
              onPress={() => send({ [idKey]: null }, t.team.removeHolder, t.team.confirmRemove)}
            />
          ) : null}
        </View>
      )}
      {open && !needsSummary ? (
        <View className="mt-3">
          {role !== "trainee" ? (
            <>
              <CheckboxRow checked={share} onToggle={() => setShare(!share)} label={t.team.shareNumber} />
              {sensitive ? <Notice icon="alert-circle" text={t.team.sensitiveShare} /> : null}
            </>
          ) : null}
          {loading ? <AppText size="caption">{t.common.loading}</AppText> : null}
          {!loading && !members.length ? (
            <AppText size="small" tone="muted">
              {t.team.noMembers}
            </AppText>
          ) : null}
          {members.map((member) => (
            <ListRow
              key={member.id}
              icon="user"
              title={member.name}
              subtitle={`${member.district ?? ""} · ${t.team.openCount(Number(member.activeCases))}`}
              onPress={() =>
                send(
                  { [idKey]: member.id, ...(role === "trainee" ? {} : { shareContact: share }) },
                  t.team.pickMember,
                  t.team.confirmAllot
                )
              }
            />
          ))}
          {scope === "district" ? (
            <Button label={t.team.widenState} variant="inverse" onPress={() => setScope("state")} />
          ) : null}
          {scope === "state" ? (
            <Button label={t.team.widenAll} variant="inverse" className="mt-2" onPress={() => setScope("all")} />
          ) : null}
          {busy ? <AppText size="caption">{t.common.loading}</AppText> : null}
        </View>
      ) : null}
    </View>
  );
}
