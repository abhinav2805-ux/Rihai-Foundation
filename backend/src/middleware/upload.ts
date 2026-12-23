import multer from "multer";
import { MAX_FILE_BYTES, MAX_FILES } from "../services/storage.service";

// Files stay in memory until they are checked; nothing from the client is written to this server's disk.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_FILE_BYTES, files: MAX_FILES, fields: 40 } });

export const oneFile = (field: string) => upload.single(field);
export const manyFiles = (field: string) => upload.array(field, MAX_FILES);
