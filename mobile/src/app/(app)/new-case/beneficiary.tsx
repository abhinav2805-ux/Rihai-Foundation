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
import { useT } from "@/i18n";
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

const CUSTODY: CustodyStatus[] = ["yes", "no", "not_sure"];

/** CL-09 */
export default function BeneficiaryDetails() {
  const { draft, update, save } = useCaseDraft();
  const t = useT();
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
    <CaseStep
      step={1}
      footer={
        <>
          <Button
            label={t.common.continue}
            trailingIcon="arrow-right"
            onPress={next}
            disabled={!valid}
          />
          <TextButton label={t.family.saveDraft} tone="muted" onPress={saveAndExit} className="mt-1" />
        </>
      }
    >
      <PageIntro
        icon={<Feather name="users" size={32} color={colors.ink} />}
        title={t.family.beneficiaryTitle}
        subtitle={t.family.beneficiarySubtitle}
      />

      <TextField
        label={t.family.fullName}
        required
        placeholder={t.family.beneficiaryName}
        autoCapitalize="words"
        value={form.fullName}
        onChangeText={(fullName) => set({ fullName })}
      />
      <SelectField
        label={t.family.relationship}
        required
        placeholder={t.family.selectRelationship}
        value={form.relationship}
        options={RELATIONSHIPS.map((item) => ({
          value: item.value,
          label:
            {
              Parent: t.family.relParent,
              Spouse: t.family.relSpouse,
              Child: t.family.relChild,
              Sibling: t.family.relSibling,
              "Legal Advocate / Representative": t.family.relAdvocate,
              "Friend / Acquaintance": t.family.relFriend,
              Other: t.family.relOther,
            }[item.value] ?? item.label,
        }))}
        onChange={(relationship) => set({ relationship })}
      />
      {form.relationship === "Other" ? (
        <TextField
          label={t.family.relationship}
          required
          placeholder={t.family.specifyRelationship}
          value={form.otherRelationship}
          onChangeText={(otherRelationship) => set({ otherRelationship })}
        />
      ) : null}
      <TextField
        label={t.family.guardian}
        optional
        placeholder={t.family.enterName}
        autoCapitalize="words"
        value={form.guardianName}
        onChangeText={(guardianName) => set({ guardianName })}
      />

      <View className="mb-5 border-t border-line pt-5">
        <AppText size="small" weight="semibold" className="mb-3">
          {t.family.inCustody} *
        </AppText>
        {CUSTODY.map((value) => {
          const selected = form.custody === value;
          const label = value === "yes" ? t.family.yes : value === "no" ? t.family.no : t.family.notSure;
          return (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => set({ custody: value })}
              className={`mb-2 min-h-[52px] flex-row items-center justify-between rounded-lg border px-4 ${
                selected ? "border-ink bg-canvas" : "border-line bg-white"
              }`}
            >
              <AppText>{label}</AppText>
              <RadioDot selected={selected} />
            </Pressable>
          );
        })}
      </View>

      {form.custody === "yes" ? (
        <TextField
          label={t.family.jailName}
          optional
          placeholder={t.family.jailPlaceholder}
          value={form.facility}
          onChangeText={(facility) => set({ facility })}
        />
      ) : null}

      <Notice icon="info" text={t.family.bestKnowledge} />
    </CaseStep>
  );
}
