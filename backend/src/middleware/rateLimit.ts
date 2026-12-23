import { rateLimit } from "express-rate-limit";
import { env } from "../config/env";

const limiter = (minutes: number, max: number) =>
  rateLimit({
    windowMs: minutes * 60_000,
    limit: max * env.rateLimitFactor,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({ message: "Too many requests. Please try again later.", code: "rate_limit" });
    },
  });

export const generalLimit = limiter(15, 600);
export const signInLimit = limiter(15, 40);
export const publicWriteLimit = limiter(60, 60);
