import { Router } from "express";
import { query } from "../config/db";
import { env } from "../config/env";

const router = Router();

router.get("/", (_req, res) => {
  res.json({ status: "ok", service: "rihai-foundation-api" });
});

/** Says whether the database answers and which outside services are configured (never their values). */
router.get("/ready", async (_req, res) => {
  let database = false;
  try {
    await query("select 1");
    database = true;
  } catch (error) {
    console.error("Readiness check failed:", (error as Error).message);
  }
  res.status(database ? 200 : 503).json({
    database,
    otp: !!env.sms.apiKey,
    fileStorage: env.fileStorage === "drive" ? !!env.driveUpload : !!env.s3,
    storageProvider: env.fileStorage,
    oldDriveFiles: !!env.drive,
  });
});

export default router;
