import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import argon2 from "argon2";

export const newToken = () => randomBytes(32).toString("base64url");
export const sha256Hex = (value: string) => createHash("sha256").update(value, "utf8").digest("hex");
/** Takes the same time whether the texts match or not. */
export const sameText = (a: string, b: string) => {
  const left = Buffer.from(sha256Hex(a));
  const right = Buffer.from(sha256Hex(b));
  return timingSafeEqual(left, right);
};
export const newDigits = (length: number) => String(randomInt(0, 10 ** length)).padStart(length, "0");
export const newCode = (prefix: string, bytes = 4) => prefix + randomBytes(bytes).toString("hex").toUpperCase();

export const hashPin = (pin: string) => argon2.hash(pin, { type: argon2.argon2id });

/** Accepts both new (argon2id) PINs and PINs carried over from the old Google Sheet system. */
export async function verifyPin(pin: string, hash: string, salt: string | null, algo: string): Promise<boolean> {
  if (algo === "argon2id") return argon2.verify(hash, pin);
  const expected = Buffer.from(hash);
  const actual = Buffer.from(createHash("sha256").update(`${salt ?? ""}:${pin}`, "utf8").digest("base64"));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
