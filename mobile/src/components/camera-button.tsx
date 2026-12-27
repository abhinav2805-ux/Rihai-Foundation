import { Feather } from "@expo/vector-icons";
import { type CameraType, CameraView, useCameraPermissions } from "expo-camera";
import { useRef, useState } from "react";
import { ActivityIndicator, Image, Linking, Modal, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/app-text";
import { Button, TextButton } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/display";
import { useSubmit } from "@/hooks/use-submit";
import { useT } from "@/i18n";
import { photoFile } from "@/services/photos";
import { colors } from "@/theme/colors";
import type { Attachment } from "@/types";

type Shot = { uri: string; width: number; height: number };

/** Opens the camera inside the app. The person can turn between the back and front camera, look at the photo and take it again. */
export function CameraButton({
  onPhoto,
  start = "back",
  label,
}: {
  onPhoto: (photo: Attachment) => void | Promise<void>;
  start?: CameraType;
  label?: string;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <TextButton label={label ?? t.camera.take} icon="camera" onPress={() => setOpen(true)} />
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        {open ? <CameraScreen start={start} onPhoto={onPhoto} onClose={() => setOpen(false)} /> : null}
      </Modal>
    </>
  );
}

function CameraScreen({
  start,
  onPhoto,
  onClose,
}: {
  start: CameraType;
  onPhoto: (photo: Attachment) => void | Promise<void>;
  onClose: () => void;
}) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const camera = useRef<CameraView>(null);
  const [permission, ask] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>(start);
  const [light, setLight] = useState(false);
  const [ready, setReady] = useState(false);
  const [shot, setShot] = useState<Shot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { run, busy } = useSubmit();

  function take() {
    run(async () => {
      setError(null);
      try {
        const picture = await camera.current?.takePictureAsync({ quality: 0.85 });
        if (picture) setShot(picture);
      } catch (cause) {
        if (__DEV__) console.warn("Could not take the photo", cause);
        setError(t.camera.failed);
      }
    });
  }

  function use() {
    if (!shot) return;
    run(async () => {
      setError(null);
      try {
        await onPhoto(await photoFile(shot));
        onClose();
      } catch (cause) {
        if (__DEV__) console.warn("Could not keep the photo", cause);
        setError(t.camera.failed);
      }
    });
  }

  const frame = { paddingTop: insets.top, paddingBottom: insets.bottom + 12 };

  if (!permission) return <View className="flex-1 bg-white" />;

  if (!permission.granted) {
    return (
      <View className="flex-1 justify-center bg-white px-6" style={frame}>
        <View className="items-center">
          <Feather name="camera-off" size={34} color={colors.muted} />
        </View>
        <AppText className="my-5 text-center">{permission.canAskAgain ? t.camera.why : t.camera.denied}</AppText>
        {permission.canAskAgain || Platform.OS === "web" ? (
          <Button label={t.camera.allow} onPress={() => void ask()} />
        ) : (
          <Button label={t.sathiVisit.openSettings} onPress={() => void Linking.openSettings()} />
        )}
        <TextButton label={t.common.cancel} onPress={onClose} className="mt-3" />
      </View>
    );
  }

  if (shot) {
    return (
      <View className="flex-1 bg-white px-5" style={frame}>
        <Image source={{ uri: shot.uri }} style={{ flex: 1 }} resizeMode="contain" accessibilityLabel={t.camera.check} />
        <AppText size="small" tone="secondary" className="my-3 text-center">
          {t.camera.check}
        </AppText>
        <ErrorText message={error} />
        <Button label={t.camera.use} icon="check" loading={busy} onPress={use} />
        <TextButton label={t.camera.again} icon="refresh-cw" onPress={() => (busy ? undefined : setShot(null))} className="mt-2" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-black" style={frame}>
      <View className="h-14 flex-row items-center justify-between px-3">
        <RoundButton icon="x" label={t.common.cancel} onPress={onClose} />
        {facing === "back" ? (
          <RoundButton icon={light ? "zap" : "zap-off"} label={t.camera.light} onPress={() => setLight(!light)} />
        ) : null}
      </View>
      <CameraView
        ref={camera}
        style={{ flex: 1 }}
        facing={facing}
        enableTorch={light && facing === "back"}
        onCameraReady={() => setReady(true)}
        onMountError={() => setError(t.camera.failed)}
      />
      {error ? (
        <AppText size="small" tone="inverse" className="px-5 pt-3 text-center" accessibilityRole="alert">
          {error}
        </AppText>
      ) : null}
      <View className="flex-row items-center justify-between px-8 pt-5">
        <View className="w-16" />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.camera.take}
          disabled={!ready || busy}
          onPress={take}
          className="h-20 w-20 items-center justify-center rounded-full border-4 border-white active:opacity-60"
        >
          {busy ? <ActivityIndicator color={colors.white} /> : <View className="h-16 w-16 rounded-full bg-white" />}
        </Pressable>
        <View className="w-16 items-center">
          <RoundButton icon="refresh-ccw" label={t.camera.turn} onPress={() => setFacing(facing === "back" ? "front" : "back")} />
          <AppText size="micro" tone="inverse" className="text-center">
            {facing === "back" ? t.camera.front : t.camera.back}
          </AppText>
        </View>
      </View>
    </View>
  );
}

function RoundButton({ icon, label, onPress }: { icon: keyof typeof Feather.glyphMap; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="h-12 w-12 items-center justify-center rounded-full active:opacity-60"
    >
      <Feather name={icon} size={24} color={colors.white} />
    </Pressable>
  );
}
