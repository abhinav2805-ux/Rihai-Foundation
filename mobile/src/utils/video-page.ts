import { PAGE_BRIDGE, pageJson } from "@/utils/page";

/** Runs inside the page. */
const SCRIPT = `
var player = null, furthest = CONFIG.start, last = CONFIG.start, ended = false;

window.fromApp = function (message) {
  if (!player || !player.seekTo) return;
  if (message.type === "goto") { furthest = last = message.at; ended = false; player.seekTo(message.at, true); }
  if (message.type === "pause") player.pauseVideo();
};

function look() {
  if (!player || !player.getCurrentTime) return;
  var at = player.getCurrentTime() || 0;
  if (!CONFIG.free) {
    // Going back is fine. Going ahead of what was watched is not.
    if (at > furthest + 3) { player.seekTo(furthest, true); at = furthest; }
    else if (at > furthest) furthest = at;
    if (player.getPlaybackRate() !== 1) player.setPlaybackRate(1);
  }
  last = at;
  tell({ type: "time", at: furthest, playing: player.getPlayerState() === 1 });
}

window.onYouTubeIframeAPIReady = function () {
  player = new YT.Player("video", {
    width: "100%", height: "100%", videoId: CONFIG.id,
    playerVars: { controls: CONFIG.free ? 1 : 0, disablekb: 1, fs: 0, rel: 0, playsinline: 1, start: Math.floor(CONFIG.start) },
    events: {
      onReady: function () { tell({ type: "ready", duration: player.getDuration() }); setInterval(look, 1000); },
      onStateChange: function (event) {
        if (event.data === 0) { if (!CONFIG.free && furthest + 5 >= player.getDuration()) furthest = player.getDuration(); tell({ type: "ended", at: furthest }); }
        if (event.data === 1) tell({ type: "playing", at: furthest, duration: player.getDuration() });
      },
      onError: function (event) { tell({ type: "failed", code: event.data }); }
    }
  });
};
var api = document.createElement("script");
api.src = "https://www.youtube.com/iframe_api";
api.onerror = function () { tell({ type: "failed", code: 0 }); };
document.head.appendChild(api);
setTimeout(function () { if (!player || !player.getDuration) tell({ type: "failed", code: 0 }); }, 25000);
`;

/** `free`: already watched, so the person may move about in it. */
export function videoPage(id: string, start: number, free: boolean) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>html,body{margin:0;height:100%;background:#000;overflow:hidden}#video{width:100%;height:100%;border:0}</style></head>
<body><div id="video"></div><script>var CONFIG=${pageJson({ id, start, free })};${PAGE_BRIDGE}${SCRIPT}</script></body></html>`;
}
