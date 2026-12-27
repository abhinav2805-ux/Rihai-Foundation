import { router } from "expo-router";
import { useState } from "react";

import { leadChannelLabel, leadWantsLabel } from "@/components/team/labels";
import { LocationFields } from "@/components/location-fields";
import { Button } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/display";
import { SelectField, TextField } from "@/components/ui/fields";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useSubmit } from "@/hooks/use-submit";
import { errorText, useT } from "@/i18n";
import { createTeamLead } from "@/services/team";

const CHANNELS = ["call", "whatsapp", "website", "instagram", "facebook", "linkedin", "google_form", "other"];
const WANTS = ["legal_help", "advocate", "volunteer", "trainee", "contact", "other"];

export default function TeamNewEnquiry() {
  const t = useT();
  const { run, busy } = useSubmit();
  const [channel, setChannel] = useState("call");
  const [wants, setWants] = useState("legal_help");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [error, setError] = useState<unknown>(null);

  return (
    <Screen header={<BackHeader />} wide>
      <SelectField
        label={t.team.enquiryChannel}
        value={channel}
        placeholder={t.team.enquiryChannel}
        options={CHANNELS.map((value) => ({ value, label: leadChannelLabel(t, value) }))}
        onChange={setChannel}
      />
      <SelectField
        label={t.team.filterPurpose}
        value={wants}
        placeholder={t.team.filterPurpose}
        options={WANTS.map((value) => ({ value, label: leadWantsLabel(t, value) }))}
        onChange={setWants}
      />
      <TextField label={t.family.fullName} value={name} onChangeText={setName} optional />
      <TextField label={t.family.mobileNumber} value={phone} onChangeText={setPhone} keyboardType="phone-pad" optional />
      <TextField voice label={t.team.enquiryMessage} value={message} onChangeText={setMessage} multiline optional />
      <LocationFields state={state} district={district} onChange={(next) => { setState(next.state); setDistrict(next.district); }} />
      <ErrorText message={error ? errorText(t, error) : null} />
      <Button
        label={t.team.saveEnquiry}
        loading={busy}
        onPress={() =>
          run(async () => {
            try {
              const created = await createTeamLead({
                channel,
                wants,
                name: name.trim() || undefined,
                phone: phone.trim() || undefined,
                message: message.trim() || undefined,
                state: state || undefined,
                district: district || undefined,
              });
              router.replace({ pathname: "/team/enquiry/[id]", params: { id: created.id } });
            } catch (cause) {
              setError(cause);
            }
          })
        }
      />
    </Screen>
  );
}
