// Writes tokens.css and tokens.json next to the built package.
import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { generateCss, tokens } from "../dist/index.js";

const outDir = new URL("../dist/", import.meta.url);
await mkdir(outDir, { recursive: true });
await writeFile(new URL("tokens.css", outDir), generateCss(tokens));
await copyFile(new URL("../src/tokens.json", import.meta.url), new URL("tokens.json", outDir));
