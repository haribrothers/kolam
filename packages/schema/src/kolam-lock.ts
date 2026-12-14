import { z } from "zod";
import { itemKind, itemStatus, primitives, semverVersion, sha256Integrity } from "./common";

export const lockedItem = z.object({
  version: semverVersion,
  registry: z.string(),
  /** Recorded for looks, which write the look block instead of files. */
  kind: itemKind.optional(),
  status: itemStatus.optional(),
  primitives: primitives.optional(),
  /** A registry override used to install the item. */
  source: z.string().optional(),
  /** GitHub sources: the resolved commit and how the ref was pinned. */
  ref: z.string().optional(),
  pin: z.enum(["branch", "tag", "commit"]).optional(),
  /** Items this item uses, so remove can refuse while another item needs it. */
  uses: z.array(z.string()).optional(),
  /** npm packages the item asked for, so remove can say which are no longer needed. */
  packages: z.array(z.string()).optional(),
  /** Installed path → hash of the file after the install transforms. */
  files: z.record(z.string(), sha256Integrity),
});

/** `kolam.lock`: what was installed, from where, and the hash of each written file. */
export const kolamLock = z.object({
  lockfileVersion: z.literal(1),
  items: z.record(z.string(), lockedItem),
});

export type LockedItem = z.infer<typeof lockedItem>;
export type KolamLock = z.infer<typeof kolamLock>;
