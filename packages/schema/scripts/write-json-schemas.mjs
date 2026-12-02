// Writes the JSON Schemas next to the built package so editors and registries can use them.
import { mkdir, writeFile } from "node:fs/promises";
import { jsonSchemas } from "../dist/index.js";

const outDir = new URL("../dist/json/", import.meta.url);
await mkdir(outDir, { recursive: true });
for (const [file, schema] of Object.entries(jsonSchemas())) {
  await writeFile(new URL(file, outDir), `${JSON.stringify(schema, null, 2)}\n`);
}
