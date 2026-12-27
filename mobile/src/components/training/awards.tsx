import { useCallback, useEffect, useMemo, useState } from "react";
import { View } from "react-native";

import { CameraButton } from "@/components/camera-button";
import { PictureCard } from "@/components/training/picture-card";
import { TextButton } from "@/components/ui/button";
import { ErrorText, Notice, SectionLabel } from "@/components/ui/display";
import { errorText, useT } from "@/i18n";
import { pickDocuments } from "@/services/files";
import { getCardPhoto, saveCardPhoto, type Training, verifyUrl } from "@/services/training";
import type { Attachment } from "@/types";
import { cardPage, certificatePage } from "@/utils/card-page";

/** After the last test: the certificate, and for a Seva Sathi the ID card. */
export function TrainingAwards({ training, onChanged }: { training: Training; onChanged: () => void }) {
  const t = useT();
  const { certificate, card } = training;
  const html = useMemo(
    () =>
      certificate
        ? certificatePage({
            name: training.name,
            place: [training.district, training.state].filter(Boolean).join(", "),
            no: certificate.no,
            issued: certificate.issued,
            days: training.days.length,
            role: training.role,
            verify: verifyUrl(certificate.no),
          })
        : null,
    [certificate, training]
  );

  return (
    <View className="mb-6">
      <Notice icon="award" text={training.approved ? t.training.complete : t.training.completeWaiting} boxed />
      {certificate && html ? (
        <>
          <SectionLabel>{t.training.certificate}</SectionLabel>
          <PictureCard
            key={certificate.no}
            html={html}
            ratio={2000 / 1414}
            maxWidth={560}
            fileName={certificate.no.replace(/\//g, "-")}
            widthMm={280}
            landscape
            alt={t.training.certificate}
          />
        </>
      ) : null}
      {card ? <IdCard training={training} card={card} onChanged={onChanged} /> : null}
    </View>
  );
}

function IdCard({ training, card, onChanged }: { training: Training; card: NonNullable<Training["card"]>; onChanged: () => void }) {
  const t = useT();
  const [photo, setPhoto] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const { hasPhoto } = training;

  const load = useCallback(() => {
    getCardPhoto().then(
      (next) => {
        setPhoto(next);
        setVersion((old) => old + 1);
      },
      (cause) => setError(errorText(t, cause))
    );
  }, [t]);
  useEffect(() => {
    if (hasPhoto) load();
  }, [hasPhoto, load]);

  async function save(file: Attachment) {
    setError(null);
    try {
      await saveCardPhoto(file);
      load();
      onChanged();
    } catch (cause) {
      setError(errorText(t, cause));
    }
  }

  async function choose() {
    try {
      const picked = await pickDocuments([], false, false);
      if (picked.files[0]) await save(picked.files[0]);
    } catch (cause) {
      setError(errorText(t, cause));
    }
  }

  const html = useMemo(
    () =>
      photo
        ? cardPage({
            name: training.name,
            district: training.district,
            state: training.state,
            idNo: card.idNo,
            issued: card.issued,
            validTill: card.validTill,
            aadhaar4: card.aadhaar4,
            photo,
            verify: verifyUrl(card.idNo),
          })
        : null,
    [photo, training.name, training.district, training.state, card.idNo, card.issued, card.validTill, card.aadhaar4]
  );

  return (
    <>
      <SectionLabel>{t.training.idCard}</SectionLabel>
      {html ? (
        <PictureCard
          key={version}
          html={html}
          ratio={638 / 1011}
          maxWidth={300}
          fileName={card.idNo.replace(/\//g, "-")}
          widthMm={54}
          alt={t.training.idCard}
        />
      ) : (
        <Notice icon="user" text={t.training.photoNeeded} />
      )}
      <View className="mt-2 flex-row flex-wrap justify-center gap-x-6">
        <CameraButton start="front" label={photo ? t.training.photoAgain : t.training.photoTake} onPhoto={save} />
        <TextButton label={t.training.photoChoose} icon="image" onPress={() => void choose()} />
      </View>
      <ErrorText message={error} />
    </>
  );
}
