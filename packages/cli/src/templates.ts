import { fileURLToPath } from "node:url";

/** The CLI's `templates/` folder: the registry starter and the preview app. */
export function templatesDir(): string {
  return fileURLToPath(new URL("../templates/", import.meta.url));
}
