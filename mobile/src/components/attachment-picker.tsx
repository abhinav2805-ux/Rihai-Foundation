import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { TextButton } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/display";
import { errorText, useT } from "@/i18n";
import { MAX_FILES, pickDocuments } from "@/services/files";
import { colors } from "@/theme/colors";
import type { Attachment } from "@/types";

export function AttachmentPicker({
  files,
  onChange,
  keepForDraft = false,
}: {
  files: Attachment[];
  onChange: (files: Attachment[]) => void;
  keepForDraft?: boolean;
}) {
  const t = useT();
  const [error, setError] = useState<string | null>(null);

  async function add() {
    try {
      const result = await pickDocuments(files, keepForDraft);
      setError(result.error);
      onChange(result.files);
    } catch (cause) {
      setError(errorText(t, cause));
    }
  }

  return (
    <View>
      {files.map((file, index) => (
        <View
          key={`${file.uri}-${index}`}
          className="mb-2 min-h-[52px] flex-row items-center rounded-lg border border-line pl-4"
        >
          <Feather name="file" size={18} color={colors.ink} />
          <AppText size="small" numberOfLines={1} className="ml-3 flex-1">
            {file.name}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.family.removeFile(file.name)}
            onPress={() => onChange(files.filter((_, at) => at !== index))}
            className="h-11 w-11 items-center justify-center active:opacity-60"
          >
            <Feather name="x" size={18} color={colors.muted} />
          </Pressable>
        </View>
      ))}
      {files.length < MAX_FILES ? (
        <TextButton label={t.family.addFile} icon="paperclip" onPress={add} />
      ) : null}
      <AppText size="caption" tone="muted" className="mb-3 text-center">
        {t.family.fileLimits(MAX_FILES)}
      </AppText>
      <ErrorText message={error} />
    </View>
  );
}
