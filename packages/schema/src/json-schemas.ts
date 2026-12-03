import { z } from "zod";
import { kolamJson } from "./kolam-json";
import { kolamLock } from "./kolam-lock";
import { registryIndex, registryItem } from "./registry-item";
import { registryManifest } from "./registry-manifest";

/** JSON Schemas generated from the Zod schemas, keyed by the file name they are published as. */
export function jsonSchemas(): Record<string, unknown> {
  const input = (schema: z.ZodType) =>
    z.toJSONSchema(schema, { io: "input", unrepresentable: "any" });
  return {
    "kolam.schema.json": input(kolamJson),
    "kolam-lock.schema.json": input(kolamLock),
    "kolam-registry.schema.json": input(registryManifest),
    "registry-item.schema.json": input(registryItem),
    "registry-index.schema.json": input(registryIndex),
  };
}
