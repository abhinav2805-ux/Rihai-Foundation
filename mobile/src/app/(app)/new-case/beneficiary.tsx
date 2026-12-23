import { Feather } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { CaseStep } from "@/components/case-step";
import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { Notice, PageIntro } from "@/components/ui/display";
import { SelectField, TextField } from "@/components/ui/fields";
import { RadioDot } from "@/components/ui/selection";
import { RELATIONSHIPS } from "@/constants/options";
import { useCaseDraft } from "@/context/case-draft";
import { colors } from "@/theme/colors";
import type { CaseDraft, CustodyStatus } from "@/types";

type Beneficiary = NonNullable<CaseDraft["beneficiary"]>;

const EMPTY: Beneficiary = {
  fullName: "",
  relationship: "",
  otherRelationship: "",
  guardianName: "",
  custody: null,
  facility: "",
};

const CUSTODY: { value: CustodyStatus; label: string }[] = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
  { value: "not_sure", label: "Not sure" },
];

/** CL-09 */
export default function BeneficiaryDetails() {
  const { draft, update, save } = useCaseDraft();
  const [form, setForm] = useState<Beneficiary>(draft.beneficiary ?? EMPTY);

  if (draft.beneficiaryKind !== "someone_else") return <Redirect href="/new-case" />;

  function set(patch: Partial<Beneficiary>) {
    setForm((current) => ({ ...current, ...patch }));
  }

  const valid =
    form.fullName.trim().length > 1 &&
    !!form.relationship &&
    (form.relationship !== "Other" || form.otherRelationship.trim().length > 1) &&
    !!form.custody;

  async function next() {
    await save(update({ beneficiary: form }));
    router.push("/new-case/incident");
  }

  async function saveAndExit() {
    await save(update({ beneficiary: form }));
    router.dismissTo("/home");
  }

  return (
    <CaseStep step={1}>
      <PageIntro
        icon={<Feather name="users" size={32} color={colors.ink} />}
        title="Beneficiary details"
        subtitle="Tell us about the person who needs legal assistance."
      />

      <TextField
        label="Full name"
        required
        placeholder="Enter beneficiary's full name"
        autoCapitalize="words"
        value={form.fullName}
        onChangeText={(fullName) => set({ fullName })}
      />
      <SelectField
        label="Your relationship to this person"
        required
        placeholder="Select relationship"
        value={form.relationship}
        options={RELATIONSHIPS}
        onChange={(relationship) => set({ relationship })}
      />
      {form.relationship === "Other" ? (
        <TextField
          label="Relationship"
          required
          placeholder="Please specify relationship"
          value={form.otherRelationship}
          onChangeText={(otherRelationship) => set({ otherRelationship })}
        />
      ) : null}
      <TextField
        label="Father's / Husband's name"
        optional
        placeholder="Enter name"
        autoCapitalize="words"
        value={form.guardianName}
        onChangeText={(guardianName) => set({ guardianName })}
      />

      <View className="mb-5 border-t border-line pt-5">
        <AppText size="small" weight="semibold" className="mb-3">
          Is this person currently in custody or jail? *
        </AppText>
        {CUSTODY.map((option) => {
          const selected = form.custody === option.value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => set({ custody: option.value })}
              className={`mb-2 min-h-[52px] flex-row items-center justify-between rounded-lg border px-4 ${
                selected ? "border-ink bg-canvas" : "border-line bg-white"
              }`}
            >
              <AppText>{option.label}</AppText>
              <RadioDot selected={selected} />
            </Pressable>
          );
        })}
      </View>

      {form.custody === "yes" ? (
        <TextField
          label="Detention facility or Jail name (if known)"
          optional
          placeholder="Jail or lockup name"
          value={form.facility}
          onChangeText={(facility) => set({ facility })}
        />
      ) : null}

      <Notice icon="info" text="Please provide information to the best of your knowledge." />
      <Button
        label="Continue"
        trailingIcon="arrow-right"
        onPress={next}
        disabled={!valid}
        className="mt-5"
      />
      <TextButton label="Save draft and exit" tone="muted" onPress={saveAndExit} className="mt-2" />
    </CaseStep>
  );
}
