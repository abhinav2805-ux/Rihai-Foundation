import { useMemo, useState } from "react";
import { ActivityIndicator, Image, View } from "react-native";

import { HtmlFrame } from "@/components/html-frame";
import { Button, TextButton } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/display";
import { useSubmit } from "@/hooks/use-submit";
import { useT } from "@/i18n";
import { savePicturesAsPdf } from "@/services/picture-pdf";
import { colors } from "@/theme/colors";

/** Draws the ID card or the certificate, shows it and lets the member download it. */
export function PictureCard({
  html,
  ratio,
  maxWidth,
  fileName,
  widthMm,
  landscape,
  alt,
}: {
  html: string;
  /** Width divided by height. */
  ratio: number;
  maxWidth: number;
  fileName: string;
  widthMm: number;
  landscape?: boolean;
  alt: string;
}) {
  const t = useT();
  const { run, busy } = useSubmit();
  const [pictures, setPictures] = useState<string[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const page = useMemo(() => ({ html, attempt }), [html, attempt]);

  if (failed) {
    return (
      <View className="items-center py-4">
        <ErrorText message={t.training.drawFailed} />
        <TextButton
          label={t.common.tryAgain}
          icon="refresh-cw"
          onPress={() => {
            setFailed(false);
            setAttempt(attempt + 1);
          }}
        />
      </View>
    );
  }

  return (
    <View className="items-center">
      {pictures ? (
        <>
          {pictures.map((picture, at) => (
            <Image
              key={at}
              source={{ uri: picture }}
              accessibilityLabel={alt}
              style={{ width: "100%", maxWidth, aspectRatio: ratio, marginBottom: 12 }}
              resizeMode="contain"
            />
          ))}
          <ErrorText message={error} />
          <Button
            label={t.training.download}
            icon="download"
            loading={busy}
            className="w-full"
            onPress={() =>
              run(async () => {
                setError(null);
                try {
                  await savePicturesAsPdf(pictures, fileName, { widthMm, landscape });
                } catch {
                  setError(t.family.couldNotOpen);
                }
              })
            }
          />
        </>
      ) : (
        <>
          <ActivityIndicator color={colors.ink} />
          <View pointerEvents="none" style={{ width: 2, height: 2, opacity: 0.01 }}>
            <HtmlFrame
              key={page.attempt}
              html={page.html}
              onFail={() => setFailed(true)}
              onMessage={(message) => {
                if (message.type === "images" && Array.isArray(message.images)) setPictures(message.images as string[]);
                if (message.type === "failed") setFailed(true);
              }}
            />
          </View>
        </>
      )}
    </View>
  );
}
