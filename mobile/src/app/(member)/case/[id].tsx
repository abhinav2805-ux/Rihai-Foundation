import { useLocalSearchParams, router } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { ErrorText, ListRow, ListState, Notice, PageIntro, SectionLabel } from "@/components/ui/display";
import { SelectField, TextField } from "@/components/ui/fields";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useSession } from "@/context/session";
import { useRemoteList } from "@/hooks/use-remote-list";
import { errorText, useT } from "@/i18n";
import { getCase } from "@/services/cases";
import { respondToMatter, sendCaseUpdate } from "@/services/member";
import type { CaseDetail } from "@/types";
import { formatDate } from "@/utils/format";

const UPDATE_TYPES = ["hearing", "order", "bail", "docs", "general", "closed"] as const;

export default function MemberCase() {
  const t = useT();
  const { session } = useSession();
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(async () => [await getCase(id)], [id]);
  const { items, isLoading, error, reload } = useRemoteList(load);
  const data = items[0];

  return (
    <Screen header={<BackHeader />}>
      <ListState isLoading={isLoading} error={data ? null : error} onRetry={reload}>
        {data ? <MemberCaseBody data={data} advocate={session?.role === "advocate"} onChanged={reload} /> : null}
      </ListState>
    </Screen>
  );
}

function MemberCaseBody({
  data,
  advocate,
  onChanged,
}: {
  data: CaseDetail;
  advocate: boolean;
  onChanged: () => void;
}) {
  const t = useT();
  const { caseInfo } = data;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [type, setType] = useState<(typeof UPDATE_TYPES)[number]>("general");
  const [hearingDate, setHearingDate] = useState("");
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);
  const offered = data.allotment === "offered";

  async function answer(status: "accepted" | "declined") {
    setBusy(true);
    setError(null);
    try {
      await respondToMatter(caseInfo.id, status);
      if (status === "declined") router.replace("/home");
      else onChanged();
    } catch (cause) {
      setError(errorText(t, cause));
    }
    setBusy(false);
  }

  async function send() {
    setBusy(true);
    setError(null);
    setSent(false);
    try {
      await sendCaseUpdate(caseInfo.id, { type, hearingDate, note });
      setNote("");
      setSent(true);
      onChanged();
    } catch (cause) {
      setError(errorText(t, cause));
    }
    setBusy(false);
  }

  return (
    <>
      <PageIntro title={caseInfo.caseId} subtitle={caseInfo.status} />
      <View className="rounded-xl border border-line">
        <ListRow icon="map-pin" caption={caseInfo.district} title={`${caseInfo.district}, ${caseInfo.state}`} />
        {caseInfo.personConcerned ? (
          <View className="border-t border-line">
            <ListRow icon="user" title={caseInfo.personConcerned} />
          </View>
        ) : null}
        {caseInfo.policeStation ? (
          <View className="border-t border-line">
            <ListRow icon="home" title={caseInfo.policeStation} />
          </View>
        ) : null}
        {caseInfo.clientPhone ? (
          <View className="border-t border-line">
            <ListRow icon="phone" title={caseInfo.clientPhone} />
          </View>
        ) : null}
        {data.nextHearing ? (
          <View className="border-t border-line">
            <ListRow icon="calendar" caption={t.member.hearingDate} title={formatDate(data.nextHearing)} />
          </View>
        ) : null}
      </View>
      {caseInfo.description ? (
        <>
          <SectionLabel>{t.member.note}</SectionLabel>
          <AppText size="small">{caseInfo.description}</AppText>
        </>
      ) : null}

      {advocate && offered ? (
        <View className="mt-5">
          <Notice icon="info" text={t.member.offered} />
          <Button label={t.member.accept} onPress={() => answer("accepted")} loading={busy} className="mt-4" />
          <Button label={t.member.decline} onPress={() => answer("declined")} variant="inverse" className="mt-2" />
        </View>
      ) : null}

      {advocate && data.allotment === "accepted" ? (
        <View className="mt-5">
          <SectionLabel>{t.member.sendUpdate}</SectionLabel>
          <SelectField
            label={t.member.updateType}
            placeholder={t.member.updateType}
            value={type}
            options={UPDATE_TYPES.map((value) => ({ value, label: t.member[value] }))}
            onChange={(value) => setType(value as (typeof UPDATE_TYPES)[number])}
          />
          {type === "hearing" ? (
            <TextField
              label={t.member.hearingDate}
              placeholder="YYYY-MM-DD"
              value={hearingDate}
              onChangeText={setHearingDate}
            />
          ) : null}
          <TextField label={t.member.note} multiline value={note} onChangeText={setNote} />
          {sent ? <Notice icon="check-circle" text={t.member.sent} /> : null}
          <Button label={t.member.sendUpdate} onPress={send} loading={busy} />
        </View>
      ) : null}
      <ErrorText message={error} />
    </>
  );
}
