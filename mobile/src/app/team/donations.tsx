import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";

import { confirmAction } from "@/components/team/confirm";
import { paymentStatusLabel } from "@/components/team/labels";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { EmptyState, ListState } from "@/components/ui/display";
import { SelectField, TextField } from "@/components/ui/fields";
import { BackHeader, Screen } from "@/components/ui/screen";
import { usePagedList } from "@/hooks/use-paged-list";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { listTeamPayments, verifyTeamPayment } from "@/services/team";
import type { TeamPaymentRow } from "@/types/team";

const STATUSES = ["pending", "verified", "failed", "refunded"];

export default function TeamDonations() {
  const t = useT();
  const params = useLocalSearchParams<{ status?: string }>();
  const [status, setStatus] = useState(params.status ?? "pending");
  useEffect(() => {
    if (params.status) setStatus(params.status);
  }, [params.status]);
  const load = useCallback((page: number, limit: number) => listTeamPayments({ page, limit, status: status || undefined }), [status]);
  const list = usePagedList(load, status);

  return (
    <Screen header={<BackHeader />} wide list>
      <SelectField
        label={t.team.filterStatus}
        value={status}
        placeholder={t.team.all}
        options={[{ value: "", label: t.team.all }, ...STATUSES.map((value) => ({ value, label: paymentStatusLabel(t, value) }))]}
        onChange={setStatus}
      />
      <ListState
        isLoading={list.isLoading && list.items.length === 0}
        error={list.error ? errorText(t, list.error) : null}
        onRetry={list.reload}
      >
        <FlatList
          data={list.items}
          keyExtractor={(item) => item.id}
          onEndReached={list.loadMore}
          refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.reload} />}
          ListEmptyComponent={<EmptyState icon="heart" title={t.team.donations} message={t.team.emptyList} />}
          renderItem={({ item }) => <DonationCard item={item} onSaved={list.reload} />}
        />
      </ListState>
    </Screen>
  );
}

function DonationCard({ item, onSaved }: { item: TeamPaymentRow; onSaved: () => void }) {
  const t = useT();
  const { run, busy } = useSubmit();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  function act(next: "verified" | "failed" | "refunded", title: string, message: string) {
    run(async () => {
      if ((next === "failed" || next === "refunded") && !note.trim()) {
        setError(t.team.noteRequired);
        return;
      }
      if (!(await confirmAction(title, message, t.team.confirm, t.common.cancel))) return;
      try {
        await verifyTeamPayment(item.id, next, note.trim() || undefined);
        onSaved();
      } catch (cause) {
        setError(errorText(t, cause));
      }
    });
  }

  return (
    <View className="mb-3 rounded-xl border border-line p-4">
      <AppText weight="semibold">{item.receiptNo}</AppText>
      <AppText size="small">{item.name}</AppText>
      <AppText size="small">
        {t.team.amount}: {item.amount}
      </AppText>
      <AppText size="small">
        {t.team.utr}: {item.utr}
      </AppText>
      <AppText size="caption" tone="muted">
        {paymentStatusLabel(t, item.status)} · {String(item.created).slice(0, 10)}
      </AppText>
      {item.status === "pending" || item.status === "verified" ? (
        <TextField label={t.team.teamNote} value={note} onChangeText={setNote} optional />
      ) : null}
      {error ? (
        <AppText size="small" tone="danger">
          {error}
        </AppText>
      ) : null}
      {item.status === "pending" ? (
        <View className="gap-2">
          <Button label={t.team.verifyDonation} loading={busy} onPress={() => act("verified", t.team.verifyDonation, t.team.matchUtr)} />
          <Button label={t.team.failDonation} variant="inverse" onPress={() => act("failed", t.team.failDonation, t.team.confirmFail)} />
        </View>
      ) : null}
      {item.status === "verified" ? (
        <Button label={t.team.refundDonation} variant="inverse" loading={busy} onPress={() => act("refunded", t.team.refundDonation, t.team.confirmRefund)} />
      ) : null}
    </View>
  );
}
