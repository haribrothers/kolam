// Writes themes/<id>.json for every free built-in theme from its seed. Stops (exit 1) when a
// theme fails its contrast gate, naming the token, the ground and the ratio.
import { mkdir, writeFile } from "node:fs/promises";
import { freeThemeIds, generateTheme, tokens } from "../dist/index.js";

const dir = new URL("../themes/", import.meta.url);
await mkdir(dir, { recursive: true });
try {
  for (const id of freeThemeIds(tokens)) {
    await writeFile(
      new URL(`${id}.json`, dir),
      `${JSON.stringify(generateTheme(tokens, id), null, 2)}\n`,
    );
    console.log(`✔ themes/${id}.json`);
  }
} catch (error) {
  console.error(`✖ ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
