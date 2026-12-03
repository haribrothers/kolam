import { createHash } from "node:crypto";

/** The sha256 of a file's bytes as an integrity value: `sha256-<base64>`. */
export function integrity(content: string | Uint8Array): string {
  return `sha256-${createHash("sha256").update(content).digest("base64")}`;
}

/** Bytes of a file as stored in a built item (`utf8` text or `base64` binary). */
export function fileBytes(content: string, encoding: "utf8" | "base64" = "utf8"): Uint8Array {
  return encoding === "base64" ? Buffer.from(content, "base64") : Buffer.from(content, "utf8");
}
