import { useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/fields";

/** A short reason and the button that sends it. */
export function ReasonBox({ label, action, busy, onSend }: { label: string; action: string; busy: boolean; onSend: (reason: string) => void }) {
  const [reason, setReason] = useState("");
  return (
    <View>
      <TextField voice label={label} value={reason} onChangeText={setReason} maxLength={300} />
      <Button label={action} loading={busy} disabled={!reason.trim()} onPress={() => onSend(reason.trim())} />
    </View>
  );
}
