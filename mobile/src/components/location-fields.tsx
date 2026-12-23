import { useEffect, useState } from "react";

import { SelectField, TextField } from "@/components/ui/fields";
import { STATES } from "@/constants/options";
import { listDistricts } from "@/services/locations";

const stateOptions = STATES.map((name) => ({ value: name, label: name }));

type LocationFieldsProps = {
  state: string;
  district: string;
  onChange: (location: { state: string; district: string }) => void;
};

/** District is a list when the server provides one, otherwise free text. */
export function LocationFields({ state, district, onChange }: LocationFieldsProps) {
  const [loaded, setLoaded] = useState<{ state: string; districts: string[] } | null>(null);
  const districts = loaded?.state === state ? loaded.districts : [];

  useEffect(() => {
    if (!state) return;
    let cancelled = false;
    listDistricts(state)
      .catch(() => [])
      .then((result) => {
        if (!cancelled) setLoaded({ state, districts: result });
      });
    return () => {
      cancelled = true;
    };
  }, [state]);

  return (
    <>
      <SelectField
        label="State / Union Territory"
        required
        value={state}
        placeholder="Select your state"
        options={stateOptions}
        onChange={(next) => {
          if (next !== state) onChange({ state: next, district: "" });
        }}
      />
      {districts.length > 0 ? (
        <SelectField
          label="District"
          required
          value={district}
          placeholder="Select your district"
          options={districts.map((name) => ({ value: name, label: name }))}
          onChange={(next) => onChange({ state, district: next })}
        />
      ) : (
        <TextField
          label="District"
          required
          value={district}
          locked={!state}
          placeholder={state ? "Enter your district" : "Select a state first"}
          onChangeText={(next) => onChange({ state, district: next })}
          autoCapitalize="words"
        />
      )}
    </>
  );
}
