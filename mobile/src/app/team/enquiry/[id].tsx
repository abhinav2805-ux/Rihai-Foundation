import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Linking, View } from "react-native";

import { confirmAction } from "@/components/team/confirm";
import { leadChannelLabel, leadStatusLabel, leadWantsLabel } from "@/components/team/labels";
import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { ErrorText, ListState, SectionLabel } from "@/components/ui/display";
import { DateField } from "@/components/ui/date-field";
import { SelectField, TextField } from "@/components/ui/fields";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { getTeamLead, patchTeamLead } from "@/services/team";
import type { TeamLeadDetail } from "@/types/team";

const STATUSES = ["new", "contacted", "waiting_papers", "closed"];

export default function TeamEnquiryDetail() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [lead, setLead] = useState<TeamLeadDetail | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("new");
  const [statusPicked, setStatusPicked] = useState(false);
  const [followUp, setFollowUp] = useState("");
  const [reason, setReason] = useState("");
  const { run, busy } = useSubmit();

  const reload = useCallback(() => {
    if (!id) return;
    setLoading(true);
    getTeamLead(id)
      .then((next) => {
        setLead(next);
        setStatus(next.status);
        setStatusPicked(false);
        setFollowUp(next.nextFollowUp ? String(next.nextFollowUp).slice(0, 10) : "");
        setReason(next.declineReason ?? "");
      })
      .catch(setError)
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    reload();
  }, [reload]);

  function save(body: Record<string, unknown>) {
    run(async () => {
      if (!id) return;
      try {
        await patchTeamLead(id, body);
        reload();
      } catch (cause) {
        setError(cause);
      }
    });
  }

  return (
    <Screen header={<BackHeader />} wide>
      <ListState isLoading={loading} error={error && !lead ? errorText(t, error) : null} onRetry={reload}>
        {lead ? (
          <>
            <AppText size="title" accessibilityRole="header">
              {lead.name || lead.phone || t.team.tabEnquiries}
            </AppText>
            <AppText size="small" tone="secondary">
              {leadStatusLabel(t, lead.status)} · {leadWantsLabel(t, lead.wants)}
            </AppText>
            {lead.phone ? (
              <View className="mt-2 flex-row gap-3">
                <TextButton label={t.team.call} onPress={() => Linking.openURL(`tel:${lead.phone}`)} />
                <TextButton label={t.team.whatsapp} onPress={() => Linking.openURL(`https://wa.me/91${lead.phone}`)} />
              </View>
            ) : null}
            <SectionLabel>{t.team.enquiryChannel}</SectionLabel>
            <AppText size="small">{leadChannelLabel(t, lead.channel)}</AppText>
            <SectionLabel>{t.team.enquiryMessage}</SectionLabel>
            <AppText size="small">{lead.message || t.team.emptyList}</AppText>
            <AppText size="small">
              {lead.district}
              {lead.state ? `, ${lead.state}` : ""}
            </AppText>
            <SelectField
              label={t.team.filterStatus}
              value={STATUSES.includes(status) ? status : ""}
              placeholder={leadStatusLabel(t, lead.status)}
              options={STATUSES.map((value) => ({ value, label: leadStatusLabel(t, value) }))}
              onChange={(value) => {
                setStatus(value);
                setStatusPicked(true);
              }}
            />
            <Button
              label={t.team.saveDetails}
              disabled={!statusPicked || !STATUSES.includes(status)}
              loading={busy}
              onPress={() => save({ status })}
            />
            <DateField label={t.team.followUpDate} value={followUp} onChange={setFollowUp} optional />
            <Button
              label={t.team.saveFollowUp}
              variant="inverse"
              disabled={!followUp}
              onPress={() => save({ nextFollowUp: followUp })}
            />
            <Button
              label={t.team.clearFollowUp}
              variant="inverse"
              className="mt-2"
              disabled={!lead.nextFollowUp}
              onPress={() => save({ nextFollowUp: null })}
            />
            <TextField label={t.team.reason} value={reason} onChangeText={setReason} />
            <Button
              label={t.team.declineEnquiry}
              disabled={!reason.trim()}
              onPress={() =>
                run(async () => {
                  if (!(await confirmAction(t.team.declineEnquiry, t.team.confirmDeclineEnquiry, t.team.confirm, t.common.cancel))) return;
                  try {
                    await patchTeamLead(lead.id, { status: "declined", declineReason: reason.trim() });
                    reload();
                  } catch (cause) {
                    setError(cause);
                  }
                })
              }
            />
            {lead.status !== "registered" ? (
              <Button
                label={t.team.registerCase}
                className="mt-2"
                onPress={() => router.push({ pathname: "/team/case/new", params: { leadId: lead.id } })}
              />
            ) : null}
            <ErrorText message={error ? errorText(t, error) : null} />
          </>
        ) : null}
      </ListState>
    </Screen>
  );
}
