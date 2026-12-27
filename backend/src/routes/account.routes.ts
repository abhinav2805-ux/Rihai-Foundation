import { Router } from "express";
import * as cases from "../controllers/case.controller";
import * as profile from "../controllers/profile.controller";
import * as training from "../controllers/training.controller";
import * as visits from "../controllers/visit.controller";
import { requireRole, requireSession } from "../middleware/auth";
import { publicWriteLimit } from "../middleware/rateLimit";
import { manyFiles, oneFile } from "../middleware/upload";
import { requestDeletion } from "../services/deletion.service";

/** Everything a signed-in family, advocate, Seva Sathi or trainee uses. */
const router = Router();
const client = [requireSession, requireRole("client")];
const signedIn = [requireSession, requireRole("client", "advocate", "volunteer", "trainee", "staff")];
const member = [requireSession, requireRole("advocate", "volunteer", "trainee")];
const learner = [requireSession, requireRole("volunteer", "trainee")];

router.get("/profile", requireSession, profile.get);
router.post("/profile", requireSession, profile.create);
router.put("/profile", requireSession, profile.update);
router.post("/account/deletion-request", publicWriteLimit, requireSession, async (req, res) => {
  await requestDeletion({ phone: req.auth!.phone, source: "app" });
  res.status(202).json({ requested: true });
});
router.get("/profile/whatsapp", client, profile.getWhatsapp);
router.put("/profile/whatsapp", client, profile.setWhatsapp);

router.get("/visit-slots", client, visits.slots);
router.post("/visits", client, visits.create);
router.get("/visits/current", client, visits.current);
router.get("/visits/:id", client, visits.detail);
router.post("/visits/:id/cancel", client, visits.cancel);
router.post("/visits/:id/new-code", client, visits.newCode);
router.get("/cases", client, cases.list);
router.post("/cases", client, manyFiles("documents"), cases.create);
router.post("/cases/:ref/visit", client, visits.createForCase);
router.get("/cases/:ref/visit", signedIn, visits.detailForCase);
router.get("/cases/:ref", signedIn, cases.detail);
router.post("/cases/:ref/documents", signedIn, manyFiles("files"), cases.addDocuments);
router.post("/cases/:ref/updates", signedIn, manyFiles("files"), cases.addUpdate);
router.get("/cases/:ref/drive-documents/:driveId", signedIn, cases.driveFile);
router.get("/files/:fileId", signedIn, cases.file);

router.get("/member/cases", member, profile.memberCases);
router.post("/member/cases/:ref/response", member, cases.respond);
router.get("/member/cases/:ref/review", member, cases.getReview);
router.post("/member/cases/:ref/review", member, oneFile("review"), cases.saveReview);
router.post("/member/agreement", member, profile.agreement);
router.post("/member/id-document", member, oneFile("idCard"), profile.idDocument);

router.get("/member/training", learner, training.mine);
router.get("/member/training/days/:day", learner, training.day);
router.post("/member/training/days/:day/progress", learner, training.progress);
router.post("/member/training/tests/:no/start", learner, training.startTest);
router.post("/member/training/attempts/:id", learner, training.submitTest);
router.get("/member/photo", learner, training.getPhoto);
router.post("/member/photo", learner, oneFile("photo"), training.savePhoto);

router.get("/notifications", signedIn, cases.listNotifications);
router.post("/notifications/read-all", signedIn, cases.readAll);
router.post("/notifications/:id/read", signedIn, cases.readOne);

export default router;
