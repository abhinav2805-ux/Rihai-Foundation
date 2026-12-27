import { ReactNode, useState } from "react";
import { ActivityIndicator, View } from "react-native";

import GoogleMapPage, { type MapMark, type MapPlace, type MapView } from "@/components/google-map-page";
import { AppText } from "@/components/ui/app-text";
import { TextButton } from "@/components/ui/button";
import { useT } from "@/i18n";
import { useSession } from "@/context/session";
import { colors } from "@/theme/colors";
import { MAP_PAGE_KEY } from "@/utils/map-kind";

const NO_MARKS: MapMark[] = [];

/** Fills its parent. If the map cannot open it says so and offers another try; the rest of the screen keeps working. */
export function GoogleMap({
  view,
  marks = NO_MARKS,
  failedText,
  onMoved,
  onAgain,
  children,
}: {
  /** Where the map looks. A new value moves it. */
  view: MapView;
  marks?: MapMark[];
  failedText: string;
  /** Called with the centre each time the map comes to rest, also after the app moved it. */
  onMoved?: (centre: MapPlace) => void;
  /** Called before another try, so the caller can open the map at the right place. */
  onAgain?: () => void;
  /** Drawn over the map. */
  children?: ReactNode;
}) {
  const t = useT();
  const { language } = useSession();
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  if (state === "failed") {
    return (
      <View className="flex-1 items-center justify-center bg-subtle p-4">
        <AppText size="small" className="text-center">
          {failedText}
        </AppText>
        <TextButton
          label={t.common.tryAgain}
          icon="refresh-cw"
          underline
          onPress={() => {
            onAgain?.();
            setState("loading");
          }}
          className="mt-2"
        />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-subtle">
      <GoogleMapPage
        apiKey={MAP_PAGE_KEY}
        language={language}
        view={view}
        marks={marks}
        onReady={async () => setState("ready")}
        onFailed={async () => setState("failed")}
        onMoved={async (centre) => onMoved?.(centre)}
        dom={{ style: { flex: 1 }, scrollEnabled: false, nestedScrollEnabled: true }}
      />
      {children}
      {state === "loading" ? (
        <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
          <ActivityIndicator color={colors.ink} />
        </View>
      ) : null}
    </View>
  );
}
