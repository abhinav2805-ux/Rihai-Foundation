import { Ref, useImperativeHandle, useRef } from "react";
import { WebView } from "react-native-webview";

import { MAP } from "@/constants/map";

export type HtmlFrameHandle = { send: (message: object) => void };

/** A small page written by the app. It talks through `onMessage`, and hears `send` in its `window.fromApp`. */
export function HtmlFrame({
  html,
  onMessage,
  onFail,
  ref,
}: {
  html: string;
  onMessage: (message: { type: string } & Record<string, unknown>) => void;
  onFail?: () => void;
  ref?: Ref<HtmlFrameHandle>;
}) {
  const web = useRef<WebView<object>>(null);
  useImperativeHandle(ref, () => ({
    send: (message) => web.current?.injectJavaScript(`window.fromApp && window.fromApp(${JSON.stringify(message)}); true;`),
  }));

  return (
    <WebView<object>
      ref={web}
      // YouTube plays only on a page that has an address.
      source={{ html, baseUrl: MAP.origin }}
      originWhitelist={["*"]}
      style={{ flex: 1, backgroundColor: "transparent" }}
      scrollEnabled={false}
      allowsInlineMediaPlayback
      mediaPlaybackRequiresUserAction={false}
      setSupportMultipleWindows={false}
      allowFileAccess={false}
      geolocationEnabled={false}
      // Frames inside the page may load. The page itself never goes anywhere else.
      onShouldStartLoadWithRequest={(request) =>
        request.isTopFrame === false || request.url === "about:blank" || request.url.startsWith(MAP.origin)
      }
      onMessage={(event) => {
        try {
          onMessage(JSON.parse(event.nativeEvent.data));
        } catch {
          // Not one of ours.
        }
      }}
      onError={onFail}
      onRenderProcessGone={onFail}
      onContentProcessDidTerminate={onFail}
    />
  );
}
