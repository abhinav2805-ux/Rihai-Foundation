import { Router } from "express";
import * as c from "../controllers/admin.controller";
import * as training from "../controllers/training.controller";
import * as visits from "../controllers/admin-visit.controller";
import { requireRole, requireSession } from "../middleware/auth";
import { manyFiles, oneFile } from "../middleware/upload";

/** Team panel. Needs a login with role "staff". */
const router = Router();
router.use(requireSession, requireRole("staff"));

router.get("/stats", c.stats);
router.get("/cases", c.cases);
router.post("/cases", manyFiles("documents"), c.createCase);
router.get("/cases/:ref", c.oneCase);
router.patch("/cases/:ref", c.patchCase);
router.put("/cases/:ref/assignment", c.assign);
router.get("/visits", visits.list);
router.get("/visits/:id", visits.detail);
router.get("/visits/:id/sathis", visits.nearest);
router.post("/visits/:id/confirm", visits.confirm);
router.post("/visits/:id/hold", visits.hold);
router.post("/visits/:id/resume", visits.resume);
router.post("/visits/:id/cancel", visits.cancel);
router.post("/visits/:id/help-handled", visits.handleAlert);
router.post("/case-reviews/:id", c.checkReview);
router.get("/members", c.members);
router.get("/members/:id", c.member);
router.post("/members/:id/documents", oneFile("idCard"), c.addDocument);
router.post("/members/:id/approval", c.approval);
router.post("/members/:id/id-card", c.idCard);
router.post("/id-documents/:id/review", c.reviewDocument);
router.get("/training", training.team);
router.post("/training/videos", training.addVideo);
router.post("/training/videos/:id/remove", training.remove("videos"));
router.post("/training/questions", training.addQuestion);
router.post("/training/questions/:id/remove", training.remove("questions"));
router.get("/leads", c.leads);
router.post("/leads", c.createLead);
router.get("/leads/:id", c.lead);
router.patch("/leads/:id", c.patchLead);
router.get("/payments", c.listPayments);
router.post("/payments/:id/verify", c.verifyPayment);
router.get("/outbox", c.outbox);
router.post("/outbox/:id/sent", c.markSent);
router.post("/outbox/:id/failed", c.markFailed);

export default router;
