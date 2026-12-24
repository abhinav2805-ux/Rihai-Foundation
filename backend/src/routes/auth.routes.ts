import { Router } from "express";
import * as c from "../controllers/auth.controller";
import { requireRole, requireSession } from "../middleware/auth";
import { signInLimit } from "../middleware/rateLimit";
import { oneFile } from "../middleware/upload";

const router = Router();

router.post("/otp/send", signInLimit, c.sendOtp);
router.post("/otp/verify", signInLimit, c.verifyOtp);
router.post("/register", signInLimit, oneFile("idCard"), c.register);
router.post("/login", signInLimit, c.login);
router.post("/pin/reset", signInLimit, c.resetPin);
router.post("/pin", signInLimit, requireSession, requireRole("client"), c.setPin);
router.get("/me", requireSession, c.me);
router.post("/logout", requireSession, c.logout);

export default router;
