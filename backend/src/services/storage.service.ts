import { randomUUID } from "node:crypto";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { env } from "../config/env";
import type { Db } from "../config/db";
import { AppError, invalid, unavailable } from "../utils/errors";
import { detectFileType, safeFileName } from "../utils/fileType";
import { readDriveFile } from "./drive.service";

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_FILES = 5;

let client: S3Client | null = null;
function s3() {
  if (!env.s3) throw unavailable("storage_off", "File uploads are not set up: add the S3_* values to backend/.env");
  client ??= new S3Client({
    endpoint: env.s3.endpoint,
    region: env.s3.region,
    forcePathStyle: true,
    credentials: { accessKeyId: env.s3.accessKeyId, secretAccessKey: env.s3.secretAccessKey },
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  return { client, bucket: env.s3.bucket };
}

export type Stored = { key: string; name: string; mime: string; size: number };

/** Checks every file first, then uploads. Nothing is uploaded if any one file is not acceptable. */
export async function uploadFiles(files: Express.Multer.File[], folder: string): Promise<Stored[]> {
  const checked = files.map((file) => {
    const type = detectFileType(file.buffer);
    if (!type) throw invalid("Only photos (JPG, PNG, WEBP, HEIC) and PDF files are accepted", "bad_file");
    // multer reads names as latin1; restore Hindi and other non-English names
    const name = safeFileName(Buffer.from(file.originalname, "latin1").toString("utf8"), type.ext);
    return { file, type, name };
  });
  const done: Stored[] = [];
  try {
    for (const { file, type, name } of checked) {
      const key = `${folder}/${randomUUID()}.${type.ext}`;
      const { client: c, bucket } = s3();
      await c.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: file.buffer, ContentType: type.mime }));
      done.push({ key, name, mime: type.mime, size: file.size });
    }
  } catch (error) {
    await removeFiles(done);
    if (error instanceof AppError) throw error;
    console.error("Upload failed:", (error as Error).message);
    throw new AppError(502, "upload_failed", "The file could not be saved. Please try again.");
  }
  return done;
}

export async function removeFiles(stored: Stored[]) {
  for (const item of stored) {
    try {
      const { client: c, bucket } = s3();
      await c.send(new DeleteObjectCommand({ Bucket: bucket, Key: item.key }));
    } catch (error) {
      console.error("Could not remove an unused upload:", (error as Error).message);
    }
  }
}

export async function saveFileRow(db: Db, item: Stored, uploadedBy: string | null): Promise<string> {
  const { rows } = await db.query<{ id: string }>(
    `insert into files (storage, storage_key, file_name, mime_type, size_bytes, uploaded_by)
     values ('neon', $1, $2, $3, $4, $5) returning id`,
    [item.key, item.name, item.mime, item.size, uploadedBy]
  );
  return rows[0]!.id;
}

export async function readFile(storage: string, key: string): Promise<Buffer> {
  if (storage === "drive") return readDriveFile(key);
  const { client: c, bucket } = s3();
  try {
    const result = await c.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    return Buffer.from(await result.Body!.transformToByteArray());
  } catch (error) {
    console.error("Download failed:", (error as Error).message);
    throw new AppError(502, "download_failed", "The file could not be opened. Please try again.");
  }
}
