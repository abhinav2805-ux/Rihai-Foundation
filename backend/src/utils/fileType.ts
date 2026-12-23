/** Decides the type from the file's first bytes, never from its name. Only photos and PDFs are accepted. */
export function detectFileType(buffer: Buffer): { mime: string; ext: string } | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return { mime: "image/png", ext: "png" };
  if (buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP")
    return { mime: "image/webp", ext: "webp" };
  if (buffer.toString("ascii", 4, 8) === "ftyp" && /^(heic|heix|hevc|mif1|msf1)$/.test(buffer.toString("ascii", 8, 12)))
    return { mime: "image/heic", ext: "heic" };
  if (buffer.toString("ascii", 0, 5) === "%PDF-") return { mime: "application/pdf", ext: "pdf" };
  return null;
}

export function safeFileName(name: string, ext: string): string {
  const base = name.replace(/\.[^.]*$/, "").replace(/[^\p{L}\p{M}\p{N} _-]+/gu, "_").trim().slice(0, 80);
  return `${base || "file"}.${ext}`;
}
