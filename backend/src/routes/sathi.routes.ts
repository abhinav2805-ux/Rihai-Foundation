import { Router } from "express";
import * as c from "../controllers/sathi.controller";
import { requireRole, requireSession } from "../middleware/auth";
import { manyFiles } from "../middleware/upload";

/** Home visits for a Seva Sathi. Approval is checked in the services. */
const router = Router();
router.use(requireSession, requireRole("volunteer"));

// POST, so the Seva Sathi's location travels in the body and never in an address that a server may log.
router.post("/nearby", c.nearby);
router.get("/", c.mine);
router.get("/:id", c.detail);
router.post("/:id/leave", c.leave);
router.post("/:id/position", c.position);
router.post("/:id/arrive", c.arrive);
router.post("/:id/code", c.code);
router.get("/:id/papers", c.getPapers);
router.post("/:id/papers", manyFiles("files"), c.addPapers);
router.patch("/:id/details", c.saveDetails);
router.post("/:id/finish", c.finish);
router.post("/:id/cannot-go", c.cannotGo);
router.post("/:id/help", c.help);
router.post("/:id/offer", c.offer);
router.post("/:id/withdraw", c.withdraw);

export default router;
