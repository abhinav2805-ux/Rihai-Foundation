import { Modal, Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/display";
import { useT } from "@/i18n";

/** Asks, before the form, whether a Seva Sathi should visit. */
export function VisitOffer({
  open,
  busy,
  error,
  onYes,
  onNo,
  onClose,
}: {
  open: boolean;
  busy: boolean;
  error: string | null;
  onYes: () => void;
  onNo: () => void;
  onClose: () => void;
}) {
  const t = useT();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable className="flex-1 justify-end bg-black/40" onPress={onClose}>
        <Pressable className="rounded-t-2xl bg-white px-5 pb-8 pt-5" onPress={() => undefined}>
          <AppText size="title">{t.family.visitAsk}</AppText>
          <View className="mt-4 gap-2">
            <AppText size="small">{t.family.visitHelpRegister}</AppText>
            <AppText size="small">{t.family.visitHelpPapers}</AppText>
            <AppText size="small">{t.family.visitHelpMap}</AppText>
            <AppText size="small">{t.family.visitHelpCode}</AppText>
          </View>
          <ErrorText message={error} />
          <Button label={t.family.visitYes} onPress={onYes} loading={busy} className="mt-5" />
          <Button label={t.family.visitNo} variant="inverse" onPress={onNo} className="mt-2 border border-ink" />
          <TextButton label={t.common.cancel} tone="muted" onPress={onClose} className="mt-2" />
        </Pressable>
      </Pressable>
    </Modal>
  );
}
