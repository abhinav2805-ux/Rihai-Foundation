import app from "./app";
import { connectDatabase, pool } from "./config/db";
import { env } from "./config/env";

async function start() {
  await connectDatabase();
  const server = app.listen(env.port, () => {
    console.log(`API running on http://localhost:${env.port}/api`);
    if (!env.sms.apiKey) console.warn("OTP is OFF: add TWOFACTOR_API_KEY to .env (needed for sign-in and registration).");
    if (env.fileStorage === "drive") {
      if (!env.driveUpload) console.warn("File uploads are OFF: run npm run drive:setup to connect Google Drive.");
    } else if (!env.s3) console.warn("File uploads are OFF: add the S3_* values to .env.");
  });
  const stop = () => server.close(() => void pool.end().then(() => process.exit(0)));
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}

start().catch((error) => {
  console.error("Could not start:", (error as Error).message);
  process.exit(1);
});
