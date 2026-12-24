import { Router } from "express";
import * as c from "../controllers/public.controller";
import { publicWriteLimit } from "../middleware/rateLimit";

/** No login needed. */
const router = Router();

router.get("/locations/states", c.states);
router.get("/locations/districts", c.districts);
router.get("/locations/police-stations", c.policeStations);
router.get("/case-types", c.caseTypes);

router.get("/public/stats", c.stats);
router.get("/public/support", c.support);
router.post("/public/track", publicWriteLimit, c.track);
router.post("/public/leads", publicWriteLimit, c.lead);
router.post("/public/donations", publicWriteLimit, c.donate);
router.get("/public/donations/receipt", publicWriteLimit, c.receipt);
router.get("/public/id-cards/verify", publicWriteLimit, c.idCard);

export default router;
