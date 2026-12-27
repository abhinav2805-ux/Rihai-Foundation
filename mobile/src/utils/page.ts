/** Values go into our own pages only as JSON, so nothing typed by a person can run there. */
export const pageJson = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

/** `tell(message)` for the page, and `window.fromApp` for what the app sends. Works in the phone and in the browser. */
export const PAGE_BRIDGE = `
function tell(message) {
  var text = JSON.stringify(message);
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(text);
  else window.parent.postMessage(text, "*");
}
window.addEventListener("message", function (event) {
  if (event.source !== window.parent || typeof event.data !== "string") return;
  try { if (window.fromApp) window.fromApp(JSON.parse(event.data)); } catch (error) {}
});`;
