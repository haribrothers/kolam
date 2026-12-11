import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import type { BuiltInIconPackId } from "@kolamui/icons/data";
import { describe, expect, it } from "vitest";
import { kolamPackExports } from "./icon-pack-exports";
import {
  loadPackSet,
  packIconCode,
  packIconName,
  packIconSourceLine,
  searchPackIcons,
} from "./icon-pack-sets";

const packs = Object.keys(kolamPackExports) as BuiltInIconPackId[];

/** The exports an adapter's source draws the Kolam names with, aliases resolved. */
function adapterExports(pack: BuiltInIconPackId): string[] {
  const require = createRequire(import.meta.url);
  const root = path.dirname(require.resolve("@kolamui/icons/package.json"));
  const source = readFileSync(path.join(root, "src", `${pack}.tsx`), "utf8");
  const aliases = new Map<string, string>();
  for (const block of source.matchAll(/import \{([^}]*)\} from "[^"]+";/g)) {
    for (const part of (block[1] ?? "").split(",")) {
      const match = part.trim().match(/^(?:type\s+)?(\w+)(?:\s+as\s+(\w+))?$/);
      if (match?.[1]) aliases.set(match[2] ?? match[1], match[1]);
    }
  }
  const used = new Set<string>();
  const drawn = /^\s+"?[a-z0-9-]+"?: (?:\/\* @__PURE__ \*\/ )?(?:lucideDrawing|draw)\(([^)]*)\)/gm;
  for (const match of source.matchAll(drawn)) {
    for (const name of (match[1] ?? "").split(",")) {
      used.add(aliases.get(name.trim()) ?? name.trim());
    }
  }
  return [...used].sort();
}

// A pack's whole set is a large module; loading one on a busy machine takes a few seconds.
describe("US-ICN-02 every icon of the chosen pack (D-196)", { timeout: 60_000 }, () => {
  it.each(packs)("keeps the %s exports the Kolam names use in step with the adapter", (pack) => {
    expect([...kolamPackExports[pack]].sort()).toEqual(adapterExports(pack));
  });

  it.each(packs)(
    "lists each %s drawing once, without the ones the Kolam names show",
    async (pack) => {
      const set = await loadPackSet(pack);
      expect(set.icons.length).toBeGreaterThan(200);
      const names = set.icons.map((icon) => icon.name);
      expect(new Set(set.icons.map((icon) => icon.exportName)).size).toBe(set.icons.length);
      expect([...names].sort()).toEqual(names);
      for (const icon of set.icons) expect(set.drawings.has(icon.exportName)).toBe(true);
      // A drawing a Kolam name uses, under any of its aliases, isn't listed again.
      const exportNames = new Set(set.icons.map((icon) => icon.exportName));
      for (const used of kolamPackExports[pack]) expect(exportNames.has(used)).toBe(false);
    },
  );

  it("names a pack icon the way the browser shows it", () => {
    expect(packIconName("lucide", "RocketLaunch")).toBe("rocket-launch");
    expect(packIconName("phosphor", "RocketLaunchIcon")).toBe("rocket-launch");
    expect(packIconName("tabler", "IconRocket")).toBe("rocket");
    expect(packIconName("heroicons", "RocketLaunchIcon")).toBe("rocket-launch");
    expect(packIconName("remix", "RiRocketLine")).toBe("rocket-line");
    expect(packIconName("hugeicons", "Rocket01Icon")).toBe("rocket01");
  });

  it("finds pack icons by every word of the query", async () => {
    const lucide = await loadPackSet("lucide");
    expect(searchPackIcons("rocket", lucide.icons).map((icon) => icon.exportName)).toContain(
      "Rocket",
    );
    expect(searchPackIcons("zzqx", lucide.icons)).toEqual([]);
    expect(searchPackIcons("  ", lucide.icons)).toHaveLength(lucide.icons.length);
  });

  it("copies a pack icon as the pack's own import and element (US-ICN-03)", () => {
    expect(packIconCode("lucide", "Rocket")).toBe(
      'import { Rocket } from "lucide-react"\n\n<Rocket />',
    );
    expect(packIconCode("remix", "RiRocketLine")).toBe(
      'import { RiRocketLine } from "@remixicon/react"\n\n<RiRocketLine />',
    );
    expect(packIconCode("hugeicons", "Rocket01Icon")).toBe(
      'import { HugeiconsIcon } from "@hugeicons/react"\nimport { Rocket01Icon } from "@hugeicons/core-free-icons"\n\n<HugeiconsIcon icon={Rocket01Icon} />',
    );
    expect(packIconSourceLine("tabler")).toBe(
      "Only in Tabler. It won't change when you switch packs.",
    );
  });
});
