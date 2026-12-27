import nextStarter from "../../../../templates/next-app/kolam.json" with { type: "json" };
import viteStarter from "../../../../templates/vite-app/kolam.json" with { type: "json" };
import { starterCards } from "./templates.ts";

/** The release each starter of this build belongs to, as its kolam.json names it. */
const releases: Readonly<Record<string, string>> = {
  "next-app": nextStarter.kolam,
  "vite-app": viteStarter.kolam,
};

const inOrder = new Intl.Collator("en", { numeric: true });

/** Whether a mirror still holds an older release than this one. */
export function isBehind(mirror: unknown, release: string | undefined): boolean {
  return (
    typeof mirror === "string" && release !== undefined && inOrder.compare(mirror, release) < 0
  );
}

/**
 * The starters whose repository on GitHub still has an older release, which is so for the few
 * minutes between a release and its sync. A repository that can't be read counts as up to date:
 * the note must only show when it is true.
 */
export async function startersBehind(read: typeof fetch = fetch): Promise<string[]> {
  const found = await Promise.all(
    starterCards.map(async ({ id, url }) => {
      const file = `${url.replace("https://github.com/", "https://raw.githubusercontent.com/")}/HEAD/kolam.json`;
      try {
        const response = await read(file, { signal: AbortSignal.timeout(3000) });
        if (!response.ok) return [];
        const settings = (await response.json()) as { kolam?: unknown } | null;
        return isBehind(settings?.kolam, releases[id]) ? [id] : [];
      } catch {
        return [];
      }
    }),
  );
  return found.flat();
}
