import { useEffect, useState } from "react";
import { useWindowDimensions, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { TextButton } from "@/components/ui/button";
import { SelectField } from "@/components/ui/fields";
import { useT } from "@/i18n";
import { listDistricts, listStates } from "@/services/locations";

type LocationFieldsProps = {
  state: string;
  district: string;
  onChange: (location: { state: string; district: string }) => void;
  /** Team filters: no star, and All clears a chosen state or district. */
  optional?: boolean;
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

function LoadFailed({
  label,
  message,
  onRetry,
  optional,
}: {
  label: string;
  message: string;
  onRetry: () => void;
  optional?: boolean;
}) {
  const t = useT();
  return (
    <View className="mb-5">
      <AppText size="small" weight="medium" className="mb-2">
        {label}
        {optional ? "" : " *"}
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
export function LocationFields({ state, district, onChange, optional }: LocationFieldsProps) {
  const t = useT();
  const states = useList("states", loadStates);
  const districts = useList(state || null, listDistricts);
  const { width } = useWindowDimensions();
  const all = { value: "", label: t.team.all };
  const slot = optional && width >= 1024 ? "min-w-[180px] flex-1" : "";

  return (
    <>
      <View className={slot}>
        {states.failed ? (
          <LoadFailed label={t.location.state} message={t.location.statesFailed} onRetry={states.retry} optional={optional} />
        ) : (
          <SelectField
            label={t.location.state}
            required={!optional}
            value={state}
            placeholder={optional ? t.team.all : states.isLoading ? t.common.loading : t.location.statePlaceholder}
            disabled={states.isLoading}
            options={[...(optional ? [all] : []), ...states.items.map(({ name }) => ({ value: name, label: name }))]}
            onChange={(next) => {
              if (next !== state) onChange({ state: next, district: "" });
            }}
          />
        )}
      </View>

      <View className={slot}>
        {districts.failed ? (
          <LoadFailed label={t.location.district} message={t.location.districtsFailed} onRetry={districts.retry} optional={optional} />
        ) : state && !districts.isLoading && districts.items.length === 0 ? (
          <LoadFailed label={t.location.district} message={t.location.noDistricts} onRetry={districts.retry} optional={optional} />
        ) : (
          <SelectField
            label={t.location.district}
            required={!optional}
            value={district}
            placeholder={
              !state ? t.location.selectStateFirst : districts.isLoading ? t.common.loading : optional ? t.team.all : t.location.districtPlaceholder
            }
            disabled={!state || districts.isLoading}
            options={[...(optional ? [all] : []), ...districts.items.map((name) => ({ value: name, label: name }))]}
            onChange={(next) => onChange({ state, district: next })}
          />
        )}
      </View>
    </>
  );
}
