import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ quiet: true });

const optional = z.preprocess((v) => (v === "" ? undefined : v), z.string().optional());
const number = (fallback: number) =>
  z.preprocess((v) => (v === "" || v === undefined ? fallback : v), z.coerce.number().int().positive());

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: number(5000),
  DATABASE_URL: z
    .string({ error: "DATABASE_URL is missing. Paste your Neon connection string into backend/.env" })
    .regex(/^postgres(ql)?:\/\//, "DATABASE_URL must start with postgresql:// (paste the Neon connection string into backend/.env)"),
  DB_POOL_MAX: number(10),
  CORS_ORIGINS: optional,
  TRUST_PROXY: optional,
  SESSION_DAYS: number(90),
  TEAM_SESSION_DAYS: number(7),
  RATE_LIMIT_FACTOR: number(1),

  SMS_PROVIDER: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["messagecentral", "2factor"]).default("messagecentral")),
  MESSAGECENTRAL_CUSTOMER_ID: optional,
  MESSAGECENTRAL_AUTH_TOKEN: optional,
  MESSAGECENTRAL_PASSWORD: optional,
  MESSAGECENTRAL_EMAIL: optional,
  MESSAGECENTRAL_BASE_URL: z.preprocess((v) => (v === "" ? undefined : v), z.string().default("https://cpaas.messagecentral.com")),
  TWOFACTOR_API_KEY: optional,
  TWOFACTOR_TEMPLATE: optional,
  TWOFACTOR_BASE_URL: z.preprocess((v) => (v === "" ? undefined : v), z.string().default("https://2factor.in")),

  S3_ENDPOINT: optional,
  S3_REGION: z.preprocess((v) => (v === "" ? undefined : v), z.string().default("ap-southeast-1")),
  S3_ACCESS_KEY_ID: optional,
  S3_SECRET_ACCESS_KEY: optional,
  S3_BUCKET: optional,

  GOOGLE_SERVICE_ACCOUNT_EMAIL: optional,
  GOOGLE_PRIVATE_KEY: optional,

  FILE_STORAGE: z.preprocess((v) => (v === "" ? undefined : v), z.enum(["neon", "drive"]).default("neon")),
  GOOGLE_OAUTH_CLIENT_ID: optional,
  GOOGLE_OAUTH_CLIENT_SECRET: optional,
  GOOGLE_OAUTH_REFRESH_TOKEN: optional,
  GOOGLE_DRIVE_FOLDER_ID: optional,
  SHEET_ID: optional,

  SUPPORT_PHONE: optional,
  SUPPORT_WHATSAPP: optional,
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Configuration problem in backend/.env:");
  for (const issue of parsed.error.issues) console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
  process.exit(1);
}
const e = parsed.data;

export const env = {
  nodeEnv: e.NODE_ENV,
  port: e.PORT,
  databaseUrl: e.DATABASE_URL,
  dbPoolMax: e.DB_POOL_MAX,
  corsOrigins: e.CORS_ORIGINS?.split(",").map((s) => s.trim()).filter(Boolean) ?? [],
  trustProxy: e.TRUST_PROXY ? Number(e.TRUST_PROXY) : 0,
  sessionDays: e.SESSION_DAYS,
  teamSessionDays: e.TEAM_SESSION_DAYS,
  rateLimitFactor: e.RATE_LIMIT_FACTOR,
  sms: {
    provider: e.SMS_PROVIDER,
    /** True when the chosen provider has everything it needs. */
    ready:
      e.SMS_PROVIDER === "messagecentral"
        ? !!(e.MESSAGECENTRAL_CUSTOMER_ID && (e.MESSAGECENTRAL_AUTH_TOKEN || e.MESSAGECENTRAL_PASSWORD))
        : !!e.TWOFACTOR_API_KEY,
    setupHint:
      e.SMS_PROVIDER === "messagecentral"
        ? "add MESSAGECENTRAL_CUSTOMER_ID and MESSAGECENTRAL_AUTH_TOKEN (or MESSAGECENTRAL_PASSWORD) to backend/.env"
        : "add TWOFACTOR_API_KEY to backend/.env",
    messageCentral: {
      customerId: e.MESSAGECENTRAL_CUSTOMER_ID,
      authToken: e.MESSAGECENTRAL_AUTH_TOKEN,
      password: e.MESSAGECENTRAL_PASSWORD,
      email: e.MESSAGECENTRAL_EMAIL,
      baseUrl: e.MESSAGECENTRAL_BASE_URL.replace(/\/$/, ""),
    },
    twoFactor: {
      apiKey: e.TWOFACTOR_API_KEY,
      template: e.TWOFACTOR_TEMPLATE,
      baseUrl: e.TWOFACTOR_BASE_URL.replace(/\/$/, ""),
    },
  },
  s3:
    e.S3_ENDPOINT && e.S3_ACCESS_KEY_ID && e.S3_SECRET_ACCESS_KEY && e.S3_BUCKET
      ? {
          endpoint: e.S3_ENDPOINT,
          region: e.S3_REGION,
          accessKeyId: e.S3_ACCESS_KEY_ID,
          secretAccessKey: e.S3_SECRET_ACCESS_KEY,
          bucket: e.S3_BUCKET,
        }
      : null,
  drive:
    e.GOOGLE_SERVICE_ACCOUNT_EMAIL && e.GOOGLE_PRIVATE_KEY
      ? { email: e.GOOGLE_SERVICE_ACCOUNT_EMAIL, privateKey: e.GOOGLE_PRIVATE_KEY.replace(/\\n/g, "\n") }
      : null,
  /** Where new uploads go. Files already saved stay where they are and remain readable. */
  fileStorage: e.FILE_STORAGE,
  driveUpload:
    e.GOOGLE_OAUTH_CLIENT_ID && e.GOOGLE_OAUTH_CLIENT_SECRET && e.GOOGLE_OAUTH_REFRESH_TOKEN && e.GOOGLE_DRIVE_FOLDER_ID
      ? {
          clientId: e.GOOGLE_OAUTH_CLIENT_ID,
          clientSecret: e.GOOGLE_OAUTH_CLIENT_SECRET,
          refreshToken: e.GOOGLE_OAUTH_REFRESH_TOKEN,
          folderId: e.GOOGLE_DRIVE_FOLDER_ID,
        }
      : null,
  /** The old app's Google Sheet. Set it to keep members the same in both places. */
  sheetId: e.SHEET_ID,
  supportPhone: e.SUPPORT_PHONE,
  supportWhatsapp: e.SUPPORT_WHATSAPP,
};
