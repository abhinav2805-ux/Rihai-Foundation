import { Router } from "express";
import { z } from "zod";
import { publicWriteLimit } from "../middleware/rateLimit";
import { requestDeletion } from "../services/deletion.service";

/** The public web address Google Play asks for, for people who no longer have the app. */
const router = Router();

const page = (body: string) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Delete your account | Rihai Foundation</title>
<style>body{font:16px/1.6 system-ui,sans-serif;max-width:34rem;margin:0 auto;padding:1.5rem;color:#111}
input,button{font:inherit;width:100%;box-sizing:border-box;padding:.75rem;margin:.25rem 0 1rem;border:1px solid #bbb;border-radius:.5rem}
button{background:#111;color:#fff;border-color:#111}</style></head><body>
<h1>Delete your Rihai Foundation account</h1>${body}</body></html>`;

const form = (error = "") =>
  page(`<p>अपना खाता और डेटा हटाने का अनुरोध भेजें।</p>
<p>Send a request to delete your account and the data linked to it: your profile, ID documents, case details and uploaded files.
Our team will confirm the request on your mobile number first. Records that the law requires us to keep may be retained.</p>
<p>In the app: Profile (or Home) &rarr; Delete my account.</p>
${error ? `<p><strong>${error}</strong></p>` : ""}
<form method="post" action="/account-deletion">
<label for="name">Your name / नाम</label><input id="name" name="name" maxlength="100" required>
<label for="phone">Registered mobile number / पंजीकृत मोबाइल नंबर</label>
<input id="phone" name="phone" inputmode="numeric" pattern="[6-9][0-9]{9}" maxlength="10" required>
<button type="submit">Send request / अनुरोध भेजें</button></form>`);

const body = z.object({ name: z.string().trim().min(1).max(100), phone: z.string().trim().regex(/^[6-9]\d{9}$/) });

router.get("/", (_req, res) => void res.type("html").send(form()));

router.post("/", publicWriteLimit, async (req, res) => {
  const input = body.safeParse(req.body);
  if (!input.success) return void res.status(400).type("html").send(form("Enter your name and a 10-digit mobile number."));
  await requestDeletion({ ...input.data, source: "web" });
  // The same answer for every number, so the page does not reveal who is registered.
  res.type("html").send(page("<p>आपका अनुरोध मिल गया है।</p><p>Your request has been received. Our team will contact you on this number.</p>"));
});

export default router;
