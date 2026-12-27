import qrcode from "qrcode-generator";

import { PAGE_BRIDGE, pageJson } from "@/utils/page";

export type CardFacts = {
  name: string;
  district: string | null;
  state: string | null;
  idNo: string;
  issued: string;
  validTill: string;
  aadhaar4: string | null;
  photo: string | null;
  verify: string;
};
export type CertificateFacts = {
  name: string;
  place: string;
  no: string;
  issued: string;
  days: number;
  role: "volunteer" | "trainee";
  verify: string;
};

/** Rows of 0 and 1. */
function qrRows(text: string) {
  const code = qrcode(0, "M");
  code.addData(text);
  code.make();
  const size = code.getModuleCount();
  return Array.from({ length: size }, (_, row) => Array.from({ length: size }, (_, column) => (code.isDark(row, column) ? "1" : "0")).join(""));
}

/** The drawing tools shared by the card and the certificate. The card is the foundation's final design: 638 x 1011, 54 x 85.6 mm at 300 DPI. */
const TOOLS = `
var C = { cream: "#F3EAD3", navy: "#1F2E63", gold: "#C9A24A" }, IMG = {};
function image(src) { return new Promise(function (done) { var i = new Image(); i.onload = function () { done(i); }; i.onerror = function () { done(null); }; i.src = src; }); }
function font(name, weight, src) { var f = new FontFace(name, "url(" + src + ")", { weight: weight }); document.fonts.add(f); return f.load().catch(function () {}); }
function prepare() {
  var f = A.fonts, work = [font("RFMukta", "700", f.mukta700), font("RFMukta", "800", f.mukta800), font("RFMont", "500", f.mont500),
    font("RFMont", "700", f.mont700), font("RFMont", "800", f.mont800), font("RFSerif", "700", f.serif700)];
  Object.keys(A.images).forEach(function (n) { work.push(image(A.images[n]).then(function (i) { IMG[n] = i; })); });
  return Promise.all(work);
}
function rr(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
function txt(x, s, cx, y, f, color, ls) { x.font = f; x.fillStyle = color || C.navy; x.textAlign = "center"; x.textBaseline = "alphabetic"; try { x.letterSpacing = (ls || 0) + "px"; } catch (e) {} x.fillText(s, cx, y); try { x.letterSpacing = "0px"; } catch (e) {} }
function fit(x, s, f, size, max) { var z = size; do { x.font = f.replace("%", z); if (x.measureText(s).width <= max) break; z -= 1; } while (z > 14); return f.replace("%", z); }
function qr(x, X, Y, box) { var n = D.qr.length, cell = Math.floor((box - 20) / n), off = (box - cell * n) / 2; x.fillStyle = C.navy; for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (D.qr[r][k] === "1") x.fillRect(X + off + k * cell, Y + off + r * cell, cell, cell); }
function sheet(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return { c: c, x: c.getContext("2d") }; }
`;

const CARD = `
var W = 638, H = 1011, SOC = ["instagram", "youtube", "facebook", "whatsapp", "x", "linkedin", "telegram", "threads"];
function base() {
  var o = sheet(W, H), x = o.x; x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); rr(x, 0, 0, W, H, 28); x.fillStyle = C.cream; x.fill();
  rr(x, 244, 22, 150, 22, 11); x.fillStyle = "#fff"; x.fill(); x.lineWidth = 2; x.strokeStyle = "#d8cfb8"; x.stroke();
  x.font = "700 19.5px RFMont"; var a = "www.rihaifoundation.com", b = "+91 7906996070", wa = x.measureText(a).width, wb = x.measureText(b).width, g = 26, st = (W - (wa + g + wb)) / 2;
  x.textAlign = "left"; x.textBaseline = "alphabetic"; x.fillStyle = C.navy; x.fillText(a, st, H - 28); x.fillText(b, st + wa + g, H - 28); x.fillStyle = C.gold; x.fillText("|", st + wa + g / 2 - 3, H - 28);
  return o;
}
function cover(x, im, X, Y, w, h, r) { x.save(); rr(x, X, Y, w, h, r); x.clip(); var s = Math.max(w / im.width, h / im.height), dw = im.width * s, dh = im.height * s; x.drawImage(im, X + (w - dw) / 2, Y + (h - dh) / 2, dw, dh); x.restore(); }
function front(photo) {
  var o = base(), x = o.x, cx = W / 2; if (IMG.logo) x.drawImage(IMG.logo, cx - 115, 62, 230, 230);
  txt(x, "रिहाई फाउंडेशन", cx, 358, "800 66px RFMukta"); x.fillStyle = C.gold; x.fillRect(cx - 215, 380, 430, 2);
  txt(x, "RIHAI FOUNDATION", cx, 420, "700 34px RFSerif", C.navy, 2);
  txt(x, "BUILDING TRUST  |  CREATING VALUE  |  ENRICHING LIVES", cx, 446, "500 13.5px RFMont", C.navy, 1.2);
  var px = cx - 103, py = 474; rr(x, px, py, 206, 240, 14); x.fillStyle = "#dfe3ea"; x.fill();
  if (photo) cover(x, photo, px, py, 206, 240, 14); rr(x, px, py, 206, 240, 14); x.lineWidth = 3; x.strokeStyle = C.gold; x.stroke();
  var nm = D.name.toUpperCase(); txt(x, nm, cx, 770, fit(x, nm, "800 %px RFMont, RFMukta", 40, 570));
  x.font = "800 31px RFMont"; var r1 = "SAMAJ SEVI ", w1 = x.measureText(r1).width; x.font = "700 33px RFMukta"; var r2 = "(समाज सेवी)", w2 = x.measureText(r2).width, s0 = cx - (w1 + w2) / 2;
  x.textAlign = "left"; x.fillStyle = C.navy; x.font = "800 31px RFMont"; x.fillText(r1, s0, 814); x.font = "700 33px RFMukta"; x.fillText(r2, s0 + w1, 814);
  txt(x, "ID Number: " + D.idNo, cx, 866, "500 25px RFMont"); return o.c;
}
function back() {
  var o = base(), x = o.x, cx = W / 2; if (IMG.logo) x.drawImage(IMG.logo, cx - 60, 58, 120, 120);
  txt(x, "रिहाई फाउंडेशन", cx, 222, "800 40px RFMukta"); txt(x, "RIHAI FOUNDATION", cx, 250, "700 21px RFSerif", C.navy, 1.5);
  rr(x, cx - 110, 264, 220, 220, 10); x.lineWidth = 3; x.strokeStyle = C.gold; x.stroke(); qr(x, cx - 110, 264, 220);
  txt(x, "सत्यापन के लिए स्कैन करें · Scan to verify", cx, 508, "700 16px RFMukta, RFMont");
  var rows = [["ID Number", D.idNo], ["District", D.district], ["State", D.state], ["Date of Issue", D.issued], ["Valid Till", D.validTill], D.aadhaar4 ? ["Aadhaar", "XXXX XXXX " + D.aadhaar4 + " ✓"] : ["Photo ID", "Verified ✓"]], y = 546;
  rows.forEach(function (row) { var v = String(row[1] || "—"); x.textAlign = "left"; x.fillStyle = C.navy; x.font = "700 21px RFMont"; x.fillText(row[0], 144, y); x.font = fit(x, v, "500 %px RFMont, RFMukta", 21, 300); x.fillText(v, 304, y); y += 31; });
  y = 742; ["This identity card is issued by Rihai Foundation solely for identification of its registered", "volunteer. It is not a government identity card and does not confer any governmental,", "police or legal authority."].forEach(function (l) { txt(x, l, cx, y, "500 12px RFMont"); y += 16; });
  txt(x, "रिहाई फाउंडेशन", cx, 808, "800 19px RFMukta");
  var hh = 46, gap = 15, ws = SOC.map(function (s) { var i = IMG[s]; return i ? i.width * hh / i.height : hh; }), sx = (W - ws.reduce(function (a, b) { return a + b; }, 0) - gap * (SOC.length - 1)) / 2;
  SOC.forEach(function (s, i) { if (IMG[s]) x.drawImage(IMG[s], sx, 824, ws[i], hh); sx += ws[i] + gap; });
  txt(x, "@rihaifoundation", cx, 890, "700 14px RFMont"); return o.c;
}
prepare().then(function () { return D.photo ? image(D.photo) : null; }).then(function (photo) {
  tell({ type: "images", images: [front(photo).toDataURL("image/png"), back().toDataURL("image/png")] });
}).catch(function () { tell({ type: "failed" }); });`;

const CERTIFICATE = `
prepare().then(function () {
  var W = 2000, H = 1414, o = sheet(W, H), x = o.x, cx = W / 2; x.fillStyle = C.cream; x.fillRect(0, 0, W, H);
  x.save(); x.globalAlpha = 0.05; x.translate(cx, H / 2); x.rotate(-0.35); for (var r = -5; r <= 5; r++) txt(x, "RIHAI FOUNDATION    RIHAI FOUNDATION    RIHAI FOUNDATION", (r % 2) * 180, r * 170, "700 78px RFSerif"); x.restore();
  x.strokeStyle = C.navy; x.lineWidth = 10; x.strokeRect(44, 44, W - 88, H - 88); x.strokeStyle = C.gold; x.lineWidth = 4; x.strokeRect(66, 66, W - 132, H - 132);
  if (IMG.logo) x.drawImage(IMG.logo, cx - 105, 100, 210, 210);
  txt(x, "रिहाई फाउंडेशन", cx, 390, "800 70px RFMukta"); txt(x, "RIHAI FOUNDATION", cx, 440, "700 38px RFSerif", C.navy, 3);
  txt(x, "प्रशिक्षण प्रमाणपत्र", cx, 550, "800 66px RFMukta", "#8A6A1F"); txt(x, "CERTIFICATE OF TRAINING", cx, 606, "700 40px RFSerif", "#8A6A1F", 4);
  txt(x, "यह प्रमाणित किया जाता है कि  ·  This is to certify that", cx, 690, "700 32px RFMukta, RFMont");
  txt(x, D.name, cx, 800, fit(x, D.name, "800 %px RFMont, RFMukta", 82, 1500)); x.fillStyle = C.gold; x.fillRect(cx - 520, 828, 1040, 3);
  if (D.place) txt(x, D.place, cx, 878, "500 32px RFMont, RFMukta");
  var hi = D.role === "volunteer" ? "सेवा साथी" : "इंटर्न", en = D.role === "volunteer" ? "Seva Sathi" : "intern";
  txt(x, "ने रिहाई फाउंडेशन का " + D.days + " दिन का " + hi + " प्रशिक्षण पूरा किया है और परीक्षा उत्तीर्ण की है।", cx, 960, "700 38px RFMukta");
  txt(x, "has completed the " + D.days + "-day " + en + " training of Rihai Foundation and passed its test.", cx, 1014, "500 31px RFMont");
  rr(x, cx - 105, 1060, 210, 210, 10); x.fillStyle = "#fff"; x.fill(); qr(x, cx - 105, 1060, 210); txt(x, "Scan to verify · सत्यापन के लिए स्कैन करें", cx, 1300, "700 22px RFMukta, RFMont");
  txt(x, "प्रमाणपत्र संख्या / Certificate No.", 420, 1150, "700 27px RFMukta, RFMont"); txt(x, D.no, 420, 1196, "700 30px RFMont");
  txt(x, "दिनांक / Date", W - 420, 1150, "700 27px RFMukta, RFMont"); txt(x, D.issued, W - 420, 1196, "700 30px RFMont");
  txt(x, "Awareness training only. It is not a legal qualification or a licence to practise law.   www.rihaifoundation.com", cx, 1330, "500 20px RFMont");
  tell({ type: "images", images: [o.c.toDataURL("image/png")] });
}).catch(function () { tell({ type: "failed" }); });`;

function page(data: object, script: string) {
  // Read only when a card is drawn, because the fonts and pictures are large.
  const assets = require("@/assets/card/card-assets.json");
  return `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><script>var A=${pageJson(assets)},D=${pageJson(data)};${PAGE_BRIDGE}${TOOLS}${script}</script></body></html>`;
}

export const cardPage = (facts: CardFacts) => page({ ...facts, qr: qrRows(facts.verify) }, CARD);
export const certificatePage = (facts: CertificateFacts) => page({ ...facts, qr: qrRows(facts.verify) }, CERTIFICATE);
