import { createElement, Ref, useEffect, useImperativeHandle, useRef } from "react";

export type HtmlFrameHandle = { send: (message: object) => void };

/** The browser build of the frame in html-frame.tsx. */
export function HtmlFrame({
  html,
  onMessage,
  ref,
}: {
  html: string;
  onMessage: (message: { type: string } & Record<string, unknown>) => void;
  onFail?: () => void;
  ref?: Ref<HtmlFrameHandle>;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const hear = useRef(onMessage);
  useEffect(() => {
    hear.current = onMessage;
  }, [onMessage]);

  useImperativeHandle(ref, () => ({
    send: (message) => frame.current?.contentWindow?.postMessage(JSON.stringify(message), "*"),
  }));

  useEffect(() => {
    function listen(event: MessageEvent) {
      if (event.source !== frame.current?.contentWindow || typeof event.data !== "string") return;
      try {
        hear.current(JSON.parse(event.data));
      } catch {
        // Not one of ours.
      }
    }
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
  }, []);

  return createElement("iframe", {
    ref: frame,
    srcDoc: html,
    allow: "autoplay; encrypted-media",
    referrerPolicy: "strict-origin-when-cross-origin",
    style: { border: 0, width: "100%", height: "100%" },
  });
}
