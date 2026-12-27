import { useState } from "react";
import { View } from "react-native";

import { CameraButton } from "@/components/camera-button";
import { AppText } from "@/components/ui/app-text";
import { TextButton } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/display";
import { errorText, useT } from "@/i18n";
import { pickDocuments } from "@/services/files";
import type { Attachment } from "@/types";

/** One ID photo or PDF. The file is kept in memory until registration is submitted. */
export function IdFileField({
  label,
  hint,
  chooseLabel,
  file,
  onChange,
}: {
  label: string;
  hint: string;
  chooseLabel: string;
  file: Attachment | null;
  onChange: (file: Attachment | null) => void;
}) {
  const t = useT();
  const [error, setError] = useState<string | null>(null);

  async function choose() {
    try {
      const result = await pickDocuments([], false, false);
      setError(result.error);
      onChange(result.files[0] ?? null);
    } catch (cause) {
      setError(errorText(t, cause));
    }
  }

  return (
    <View className="mb-5">
      <AppText size="small" weight="medium" className="mb-2">
        {label} *
      </AppText>
      <AppText size="caption" tone="muted" className="mb-2">
        {hint}
      </AppText>
      {file ? (
        <AppText size="small" className="mb-2">
          {file.name}
        </AppText>
      ) : null}
      <CameraButton
        onPhoto={(photo) => {
          setError(null);
          onChange(photo);
        }}
      />
      <TextButton label={chooseLabel} icon="paperclip" onPress={choose} />
      {file ? <TextButton label={t.family.removeFile(file.name)} icon="x" onPress={() => onChange(null)} /> : null}
      <ErrorText message={error} />
    </View>
  );
}
