import { Router } from "express";
import { verifyCard } from "../services/public.service";
import { verifyCertificate } from "../services/training.service";

/** The page behind the QR code on an ID card or certificate. Numbers are written with dashes: RF-VOL-0001. */
const router = Router();

const HANDLES = [
  ["Instagram", "https://instagram.com/rihaifoundation"],
  ["YouTube", "https://youtube.com/@rihaifoundation"],
  ["Facebook", "https://www.facebook.com/profile.php?id=61597019344131"],
  ["WhatsApp Channel", "https://whatsapp.com/channel/0029Vb81bpr5fM5TDHw5VA43"],
  ["X", "https://x.com/RihaiFoundation"],
  ["LinkedIn", "https://www.linkedin.com/company/rihaifoundation/"],
  ["Telegram", "https://t.me/rihaifoundation"],
  ["Threads", "https://www.threads.com/@rihaifoundation"],
  ["Website", "https://www.rihaifoundation.com"],
] as const;

const escape = (value: string) => value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

router.get("/:no", async (req, res) => {
  const no = String(req.params.no).toUpperCase().replace(/-/g, "/");
  const card = /^RF\/VOL\/\d{4,8}$/.test(no) ? await verifyCard(no) : null;
  const certificate = /^RF\/CERT\/(VOL|INT)\/\d{5,8}$/.test(no) ? await verifyCertificate(no) : null;
  const found = card ?? certificate;
  const status = !found
    ? "This number was not found. / यह नंबर नहीं मिला।"
    : found.valid
      ? card
        ? "Valid Seva Sathi ID card / मान्य सेवा साथी पहचान पत्र"
        : "Genuine training certificate / मान्य प्रशिक्षण प्रमाणपत्र"
      : "Not valid at present / अभी मान्य नहीं है";
  const facts = found
    ? [found.name, [found.district, found.state].filter(Boolean).join(", "), card ? `Valid till ${card.validTill}` : `Issued ${certificate!.issued}`]
    : [];
  res.status(found ? 200 : 404).type("html").send(`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Rihai Foundation</title>
<style>body{font:16px/1.6 system-ui,sans-serif;max-width:30rem;margin:0 auto;padding:1.5rem;color:#171717;text-align:center}
.box{border:2px solid ${found?.valid ? "#3f7d3a" : "#ba1a1a"};border-radius:.75rem;padding:1rem;margin:1rem 0}
a{display:block;padding:.75rem;border:1px solid #ddd;border-radius:.5rem;margin:.5rem 0;color:#171717;text-decoration:none}</style></head><body>
<h1>रिहाई फाउंडेशन<br>Rihai Foundation</h1><p><strong>${escape(no)}</strong></p>
<div class="box"><strong>${status}</strong>${facts.filter(Boolean).map((fact) => `<br>${escape(String(fact))}`).join("")}</div>
${HANDLES.map(([name, url]) => `<a href="${url}" rel="noopener">${name}</a>`).join("")}</body></html>`);
});

export default router;
