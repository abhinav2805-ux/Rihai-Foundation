import { useEffect, useState } from "react";

import { TextButton } from "@/components/ui/button";
import { SelectField, TextField } from "@/components/ui/fields";
import { listPoliceStations } from "@/services/locations";

const NOT_LISTED = "__not_listed__";

type Props = {
  state: string;
  district: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
};

/** A list of the district's police stations, with typing as the fallback. */
export function PoliceStationField({ state, district, value, onChange, required = true }: Props) {
  const key = `${state}|${district}`;
  const [loaded, setLoaded] = useState<{ key: string; stations: string[] } | null>(null);
  const [typing, setTyping] = useState(false);
  const stations = loaded?.key === key ? loaded.stations : [];

  useEffect(() => {
    if (!state || !district) return;
    let cancelled = false;
    listPoliceStations(state, district)
      .catch(() => [])
      .then((result) => {
        if (!cancelled) setLoaded({ key: `${state}|${district}`, stations: result });
      });
    return () => {
      cancelled = true;
    };
  }, [state, district]);

  const manual = stations.length === 0 || typing || (!!value && !stations.includes(value));

  if (!manual) {
    return (
      <SelectField
        label="Police station"
        required={required}
        value={value}
        placeholder="Select the police station"
        options={[
          { value: NOT_LISTED, label: "Not in this list" },
          ...stations.map((name) => ({ value: name, label: name })),
        ]}
        onChange={(next) => {
          if (next === NOT_LISTED) {
            setTyping(true);
            onChange("");
          } else onChange(next);
        }}
      />
    );
  }

  return (
    <>
      <TextField
        label="Police station"
        required={required}
        placeholder="Police station or area"
        maxLength={120}
        value={value}
        onChangeText={onChange}
        helper="If you do not know it, enter the area or village."
      />
      {stations.length > 0 ? (
        <TextButton
          label="Choose from the list"
          underline
          className="-mt-4 mb-3 self-start"
          onPress={() => {
            setTyping(false);
            onChange("");
          }}
        />
      ) : null}
    </>
  );
}
