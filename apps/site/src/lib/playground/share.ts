import { z } from "../zod.ts";
import type { Primitives, Sandbox, SandboxFiles } from "./sandbox.ts";

/**
 * Share links keep the whole sandbox in the URL's hash, so nothing is stored on a server. The hash
 * holds the primitives, the theme, the registry items and every file that differs from what those
 * items and that theme give, as JSON compressed with raw DEFLATE and written in base64url. A link
 * is read defensively: a size limit before and after decompressing, then a strict schema.
 */

/** The largest compressed sandbox a link may hold. */
export const shareLimitBytes = 8 * 1024;

/** The hash key of a shared sandbox: `#sandbox=<data>`. */
export const shareHashKey = "sandbox";

/** A link longer than this was not written by the playground. */
const maxHashCharacters = Math.ceil((shareLimitBytes * 4) / 3) + 16;
/** Decompressed JSON larger than this is refused. */
const maxJsonBytes = 1024 * 1024;

const itemName = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const filePath = z
  .string()
  .regex(
    /^(?:App\.tsx|globals\.css|kolam\.json|components\/ui\/[a-z0-9-]+\.tsx|lib\/[a-z0-9-]+\.ts)$/,
  );

const sharedSandbox = z.strictObject({
  v: z.literal(1),
  p: z.enum(["base-ui", "radix"]),
  t: itemName,
  i: z.array(itemName).max(100),
  f: z.record(filePath, z.string().max(200_000)),
});
export type SharedSandbox = z.infer<typeof sharedSandbox>;

export class ShareError extends Error {}

/** The part of a sandbox a link carries: its choices and the files that differ from `baseline`. */
export function shareState(sandbox: Sandbox, baseline: SandboxFiles): SharedSandbox {
  const files: SandboxFiles = {};
  for (const [file, content] of Object.entries(sandbox.files)) {
    if (baseline[file] !== content) files[file] = content;
  }
  return { v: 1, p: sandbox.primitives, t: sandbox.theme, i: sandbox.items, f: files };
}

async function pipe(
  bytes: Uint8Array,
  stream: CompressionStream | DecompressionStream,
  limit: number,
) {
  const reader = new Blob([bytes as BlobPart]).stream().pipeThrough(stream).getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new ShareError("The shared sandbox is too large.");
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.byteLength;
  }
  return out;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function fromBase64Url(text: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) throw new ShareError("The link isn't base64url.");
  const binary = atob(text.replaceAll("-", "+").replaceAll("_", "/"));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

/** The compressed form of a shared sandbox and its size in bytes. */
export async function encodeShared(
  state: SharedSandbox,
): Promise<{ data: string; bytes: number; fits: boolean }> {
  const json = new TextEncoder().encode(JSON.stringify(state));
  const compressed = await pipe(
    json,
    new CompressionStream("deflate-raw"),
    Number.POSITIVE_INFINITY,
  );
  return {
    data: toBase64Url(compressed),
    bytes: compressed.byteLength,
    fits: compressed.byteLength <= shareLimitBytes,
  };
}

/** Reads the data of a link back into a shared sandbox; throws `ShareError` for anything else. */
export async function decodeShared(data: string): Promise<SharedSandbox> {
  if (data.length === 0 || data.length > maxHashCharacters) {
    throw new ShareError("The link is empty or too long.");
  }
  let json: string;
  try {
    const bytes = await pipe(
      fromBase64Url(data),
      new DecompressionStream("deflate-raw"),
      maxJsonBytes,
    );
    json = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch (error) {
    if (error instanceof ShareError) throw error;
    throw new ShareError("The link is cut short or damaged.");
  }
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    throw new ShareError("The link doesn't hold a sandbox.");
  }
  const parsed = sharedSandbox.safeParse(value);
  if (!parsed.success) throw new ShareError("The link doesn't hold a sandbox.");
  return parsed.data;
}

/** The share data in a URL hash such as `#sandbox=…`, or null when the hash has none. */
export function shareDataFromHash(hash: string): string | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  return params.get(shareHashKey);
}

/** The full link of a shared sandbox on a page. */
export function shareUrl(pageUrl: string, data: string): string {
  const url = new URL(pageUrl);
  url.hash = `${shareHashKey}=${data}`;
  return url.toString();
}

/** A shared sandbox's files laid over the files its items and theme give. */
export function applyShared(
  shared: SharedSandbox,
  baseline: SandboxFiles,
): { primitives: Primitives; theme: string; items: string[]; files: SandboxFiles } {
  return {
    primitives: shared.p,
    theme: shared.t,
    items: shared.i,
    files: { ...baseline, ...shared.f },
  };
}
