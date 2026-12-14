// Writes the generated files next to the built package. Invalid tokens stop the build here.
import { copyFile, mkdir, writeFile } from "node:fs/promises";
import {
  assertValidTokens,
  generateCss,
  generateDesignTokens,
  generateFigmaVariables,
  generateLooksCss,
  generateTailwindTheme,
  tokens,
} from "../dist/index.js";

assertValidTokens(tokens);

const outDir = new URL("../dist/", import.meta.url);
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
await mkdir(outDir, { recursive: true });
await writeFile(new URL("kolam.css", outDir), generateCss(tokens));
await writeFile(new URL("theme.css", outDir), generateTailwindTheme(tokens));
// Every look as a [data-look] block, for previews that show looks side by side.
await writeFile(new URL("looks.css", outDir), generateLooksCss(tokens));
await writeFile(new URL("design-tokens.json", outDir), json(generateDesignTokens(tokens)));
await writeFile(new URL("figma-variables.json", outDir), json(generateFigmaVariables(tokens)));
await copyFile(new URL("../src/tokens.json", import.meta.url), new URL("tokens.json", outDir));
