import { useEffect, useState } from "react";
import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { TextButton } from "@/components/ui/button";
import { SelectField } from "@/components/ui/fields";
import { useT } from "@/i18n";
import { listDistricts, listStates } from "@/services/locations";

type LocationFieldsProps = {
  state: string;
  district: string;
  onChange: (location: { state: string; district: string }) => void;
};

/** Loads a list for `key` (null: nothing to load yet). `load` must be a stable function. */
function useList<T>(key: string | null, load: (key: string) => Promise<T[]>) {
  const [result, setResult] = useState<{ key: string; items: T[] | null } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (key === null) return;
    let cancelled = false;
    load(key).then(
      (items) => !cancelled && setResult({ key, items }),
      () => !cancelled && setResult({ key, items: null })
    );
    return () => {
      cancelled = true;
    };
  }, [key, load, attempt]);

  const current = result?.key === key ? result : null;
  return {
    items: current?.items ?? [],
    isLoading: key !== null && !current,
    failed: !!current && current.items === null,
    retry: () => {
      setResult(null);
      setAttempt(attempt + 1);
    },
  };
}

function LoadFailed({ label, message, onRetry }: { label: string; message: string; onRetry: () => void }) {
  const t = useT();
  return (
    <View className="mb-5">
      <AppText size="small" weight="medium" className="mb-2">
        {label} *
      </AppText>
      <View className="flex-row items-center rounded-lg border border-danger px-4 py-1">
        <AppText size="small" tone="danger" className="flex-1" accessibilityRole="alert">
          {message}
        </AppText>
        <TextButton label={t.common.tryAgain} icon="refresh-cw" onPress={onRetry} />
      </View>
    </View>
  );
}

const loadStates = () => listStates();

/** State and district, both chosen from the server's lists. */
export function LocationFields({ state, district, onChange }: LocationFieldsProps) {
  const t = useT();
  const states = useList("states", loadStates);
  const districts = useList(state || null, listDistricts);

  return (
    <>
      {states.failed ? (
        <LoadFailed label={t.location.state} message={t.location.statesFailed} onRetry={states.retry} />
      ) : (
        <SelectField
          label={t.location.state}
          required
          value={state}
          placeholder={states.isLoading ? t.common.loading : t.location.statePlaceholder}
          disabled={states.isLoading}
          options={states.items.map(({ name }) => ({ value: name, label: name }))}
          onChange={(next) => {
            if (next !== state) onChange({ state: next, district: "" });
          }}
        />
      )}

      {districts.failed ? (
        <LoadFailed label={t.location.district} message={t.location.districtsFailed} onRetry={districts.retry} />
      ) : state && !districts.isLoading && districts.items.length === 0 ? (
        <LoadFailed label={t.location.district} message={t.location.noDistricts} onRetry={districts.retry} />
      ) : (
        <SelectField
          label={t.location.district}
          required
          value={district}
          placeholder={
            !state
              ? t.location.selectStateFirst
              : districts.isLoading
                ? t.common.loading
                : t.location.districtPlaceholder
          }
          disabled={!state || districts.isLoading}
          options={districts.items.map((name) => ({ value: name, label: name }))}
          onChange={(next) => onChange({ state, district: next })}
        />
      )}
    </>
  );
}
