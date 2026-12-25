import { Modal, Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { useT } from "@/i18n";

export function VisitOffer({
  open,
  onYes,
  onNo,
  onClose,
}: {
  open: boolean;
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
          <Button label={t.family.visitYes} onPress={onYes} className="mt-5" />
          <Button label={t.family.visitNo} onPress={onNo} className="mt-2" />
          <TextButton label={t.common.cancel} tone="muted" onPress={onClose} className="mt-2" />
        </Pressable>
      </Pressable>
    </Modal>
  );
}
