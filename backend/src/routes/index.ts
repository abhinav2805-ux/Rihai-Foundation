import { Router } from "express";
import account from "./account.routes";
import admin from "./admin.routes";
import auth from "./auth.routes";
import health from "./health.routes";
import publicRoutes from "./public.routes";
import sathi from "./sathi.routes";

const router = Router();

router.use("/health", health);
router.use("/auth", auth);
router.use("/admin", admin);
router.use("/member/visits", sathi);
router.use(publicRoutes);
router.use(account);

export default router;
