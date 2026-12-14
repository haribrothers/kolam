import { describe, expect, it } from "vitest";
import { iconPacksMarkdown, packCommand } from "./icon-packs-docs";
import {
  avatarSnippet,
  iconCode,
  iconSourceLine,
  seedSlug,
  showsIconPages,
  strokeRange,
} from "./icon-pages";

describe("US-ICN-02 and US-ICN-03 icon browser text", () => {
  it("says where the drawing comes from", () => {
    expect(iconSourceLine("calendar", "phosphor")).toBe("From Phosphor. Same name in every pack.");
    expect(iconSourceLine("git-branch", "heroicons")).toBe("Not in Heroicons. Lucide is used.");
    expect(strokeRange).toEqual({ min: 1, max: 3, step: 0.5, default: 2 });
  });

  it("shows both imports, PascalCase for the tree-shaken one, and the kolam.json line", () => {
    const code = iconCode("map-pin", "tabler");
    expect(code).toContain('import { Icon } from "@/components/ui/icon"');
    expect(code).toContain('<Icon name="map-pin" />');
    expect(code).toContain('import { MapPin } from "@kolamui/icons"');
    expect(code).toContain('"iconLibrary": "tabler"');
  });

  it("serves the pages on staging, and on production once phase 3 ships", () => {
    expect(showsIconPages("staging", { shippedPhase: 1 })).toBe(true);
    expect(showsIconPages("production", { shippedPhase: 2 })).toBe(false);
    expect(showsIconPages("production", { shippedPhase: 3 })).toBe(true);
  });
});

describe("US-ICN-04 icon pack docs", () => {
  it("gives every pack its command, and your own SVGs add-pack", () => {
    expect(packCommand("phosphor")).toBe("npx kolamui icons use phosphor");
    expect(packCommand("custom")).toBe("npx kolamui icons add-pack ./brand-icons --name brand");
    expect(iconPacksMarkdown().split("\n")).toHaveLength(7);
    expect(iconPacksMarkdown()).toContain("**Lucide (default)**");
  });
});

describe("US-ICN-10 avatar generator text", () => {
  it("matches the code to the controls", () => {
    expect(avatarSnippet("Vikram Rao", "kolam", "circle")).toContain(
      '<Avatar\n  seed="Vikram Rao"\n  fallback="kolam"\n  shape="circle"\n/>',
    );
    expect(avatarSnippet('Say "hi"', "initials", "square")).toContain('seed="Say \\"hi\\""');
  });

  it("names the download after the seed", () => {
    expect(seedSlug("Vikram Rao")).toBe("vikram-rao");
    expect(seedSlug("  Ánanya  K. ")).toBe("ananya-k");
    expect(seedSlug("!!!")).toBe("avatar");
  });
});
