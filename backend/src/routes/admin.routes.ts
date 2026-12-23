import { Router } from "express";
import * as c from "../controllers/admin.controller";
import { requireRole, requireSession } from "../middleware/auth";
import { manyFiles } from "../middleware/upload";

/** Team panel. Needs a login with role "staff". */
const router = Router();
router.use(requireSession, requireRole("staff"));

router.get("/stats", c.stats);
router.get("/cases", c.cases);
router.post("/cases", manyFiles("documents"), c.createCase);
router.patch("/cases/:ref", c.patchCase);
router.put("/cases/:ref/assignment", c.assign);
router.get("/members", c.members);
router.get("/members/:id", c.member);
router.post("/members/:id/approval", c.approval);
router.post("/members/:id/id-card", c.idCard);
router.post("/id-documents/:id/review", c.reviewDocument);
router.get("/leads", c.leads);
router.patch("/leads/:id", c.patchLead);
router.get("/payments", c.listPayments);
router.post("/payments/:id/verify", c.verifyPayment);
router.get("/outbox", c.outbox);
router.post("/outbox/:id/sent", c.markSent);

export default router;
