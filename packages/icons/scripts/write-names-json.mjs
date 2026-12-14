// Writes dist/names.json: every Kolam icon name with its keywords, whether it turns round in
// right-to-left text, and the packs that lack it. Runs after the build.
import { writeFile } from "node:fs/promises";
import { directionalIcons, iconKeywords, iconNames, missingIcons } from "../dist/data.js";

const names = iconNames.map((name) => ({
  name,
  keywords: iconKeywords[name],
  ...(directionalIcons.has(name) ? { directional: true } : {}),
  ...(Object.entries(missingIcons).some(([, list]) => list.includes(name))
    ? {
        missingIn: Object.entries(missingIcons)
          .filter(([, list]) => list.includes(name))
          .map(([pack]) => pack),
      }
    : {}),
}));

await writeFile(
  new URL("../dist/names.json", import.meta.url),
  `${JSON.stringify({ names }, null, 2)}\n`,
);
