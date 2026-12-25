import { ReactNode, Ref, useEffect, useImperativeHandle, useRef, useState } from "react";
import { ActivityIndicator, Linking, View } from "react-native";
import { WebView } from "react-native-webview";

import { AppText } from "@/components/ui/app-text";
import { TextButton } from "@/components/ui/button";
import { MAP } from "@/constants/map";
import { useT } from "@/i18n";
import { colors } from "@/theme/colors";
import { mapPage, type MapMark, type MapPlace, readMapMessage, setMarksScript, showPlaceScript } from "@/utils/map-page";

const NO_MARKS: MapMark[] = [];

type Page = WebView<object>;

export type OpenStreetMapHandle = { show: (centre: MapPlace, zoom: number) => void };

/** Fills its parent. Without internet it says so and offers another try; the rest of the screen keeps working. */
export function OpenStreetMap({
  start,
  zoom,
  marks = NO_MARKS,
  onMoved,
  children,
  ref,
}: {
  /** Where the map opens. Later changes go through `show`. */
  start: MapPlace;
  zoom: number;
  marks?: MapMark[];
  /** Given when the user picks a place by moving the map. */
  onMoved?: (centre: MapPlace) => void;
  /** Drawn over the map while there is one. */
  children?: ReactNode;
  ref?: Ref<OpenStreetMapHandle>;
}) {
  const t = useT();
  const web = useRef<Page>(null);
  const at = useRef({ centre: start, zoom });
  const latestMarks = useRef(marks);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [page, setPage] = useState(() => ({ id: 0, html: mapPage({ centre: start, zoom, marks }, !!onMoved) }));

  useImperativeHandle(ref, () => ({
    show(centre, nextZoom) {
      at.current = { centre, zoom: nextZoom };
      web.current?.injectJavaScript(showPlaceScript(centre, nextZoom));
    },
  }));

  useEffect(() => {
    latestMarks.current = marks;
    web.current?.injectJavaScript(setMarksScript(marks));
  }, [marks]);

  function hear(data: string) {
    const message = readMapMessage(data);
    if (message?.type === "failed") setState("failed");
    if (message?.type === "ready") {
      setState("ready");
      // Anything that changed while the page was opening.
      web.current?.injectJavaScript(setMarksScript(latestMarks.current) + showPlaceScript(at.current.centre, at.current.zoom));
    }
    if (message?.type === "moved") {
      at.current = { ...at.current, centre: { lat: message.lat, lng: message.lng } };
      onMoved?.(at.current.centre);
    }
  }

  function again() {
    setState("loading");
    setPage((old) => ({ id: old.id + 1, html: mapPage({ ...at.current, marks: latestMarks.current }, !!onMoved) }));
  }

  if (state === "failed") {
    return (
      <View className="flex-1 items-center justify-center bg-subtle p-4">
        <AppText size="small" className="text-center">
          {onMoved ? t.family.mapFailedPick : t.family.mapFailed}
        </AppText>
        <TextButton label={t.common.tryAgain} icon="refresh-cw" underline onPress={again} className="mt-2" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-subtle">
      <WebView<object>
        key={page.id}
        ref={web}
        source={{ html: page.html, baseUrl: MAP.origin }}
        originWhitelist={["*"]}
        style={{ flex: 1, backgroundColor: "transparent" }}
        scrollEnabled={false}
        // On Android this lets the map be dragged up and down inside a scrolling form.
        nestedScrollEnabled
        overScrollMode="never"
        setSupportMultipleWindows={false}
        allowFileAccess={false}
        geolocationEnabled={false}
        // The map's credit links open in the browser. The page itself never goes anywhere else.
        onShouldStartLoadWithRequest={(request) => {
          if (request.isTopFrame === false || request.url === "about:blank" || request.url.startsWith(MAP.origin)) return true;
          if (request.url.startsWith("https://")) void Linking.openURL(request.url);
          return false;
        }}
        onMessage={(event) => hear(event.nativeEvent.data)}
        onError={() => setState("failed")}
        onRenderProcessGone={() => setState("failed")}
        onContentProcessDidTerminate={() => setState("failed")}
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
