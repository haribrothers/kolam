import { describe, expect, it } from "vitest";
import {
  areaChips,
  areaFromQuery,
  areaQuery,
  type ChangelogRelease,
  compareVersions,
  filterReleases,
  inlineParts,
  pageSizeFor,
  releaseAnchor,
  releaseSchema,
  releasesPerPage,
  sortReleases,
} from "./changelog";
import { sampleReleases } from "./changelog-sample";

const release = (version: string, date: string, area = "components"): ChangelogRelease => ({
  version,
  date,
  title: `Release ${version}`,
  entries: [{ type: "new", area: area as "components", text: "Something new." }],
});

describe("US-SITE-22 Read releases by area", () => {
  it("accepts a release with a semver version, a date, a title and tagged entries", () => {
    const parsed = releaseSchema.parse({
      version: "0.2.0",
      date: "2026-12-01",
      title: "Toast rewrite",
      entries: [{ type: "fixed", area: "cli", text: "A fix." }],
    });
    expect(parsed.version).toBe("0.2.0");
    expect(parsed.date).toBe("2026-12-01");
  });

  it("reads a YAML date as YYYY-MM-DD", () => {
    const parsed = releaseSchema.parse({
      version: "1.0.0-rc.1",
      date: new Date("2026-12-01T00:00:00Z"),
      title: "Release candidate",
      entries: [{ type: "new", area: "blocks", text: "A block." }],
    });
    expect(parsed.date).toBe("2026-12-01");
  });

  it("refuses a version that isn't semver, an unknown kind or area and an empty release", () => {
    const base = {
      version: "0.2.0",
      date: "2026-12-01",
      title: "T",
      entries: [{ type: "new", area: "cli", text: "x" }],
    };
    expect(releaseSchema.safeParse({ ...base, version: "v2" }).success).toBe(false);
    expect(releaseSchema.safeParse({ ...base, version: "0.2" }).success).toBe(false);
    expect(releaseSchema.safeParse({ ...base, date: "1 December" }).success).toBe(false);
    expect(releaseSchema.safeParse({ ...base, entries: [] }).success).toBe(false);
    expect(
      releaseSchema.safeParse({ ...base, entries: [{ type: "added", area: "cli", text: "x" }] })
        .success,
    ).toBe(false);
    expect(
      releaseSchema.safeParse({ ...base, entries: [{ type: "new", area: "pricing", text: "x" }] })
        .success,
    ).toBe(false);
  });

  it("needs a migration note for a breaking entry, and only then", () => {
    const breaking = {
      version: "0.3.0",
      date: "2026-12-02",
      title: "T",
      entries: [{ type: "breaking", area: "components", text: "Toast moved." }],
    };
    expect(releaseSchema.safeParse(breaking).success).toBe(false);
    expect(
      releaseSchema.safeParse({ ...breaking, breaking: "Run `npx kolamui update toast`." }).success,
    ).toBe(true);
    expect(
      releaseSchema.safeParse({
        ...breaking,
        entries: [{ type: "new", area: "cli", text: "x" }],
        breaking: "Nothing breaks.",
      }).success,
    ).toBe(false);
  });

  it("orders releases newest first, by date and then by semver", () => {
    const sorted = sortReleases([
      release("0.9.0", "2026-10-01"),
      release("0.10.0", "2026-11-01"),
      release("0.10.1", "2026-11-01"),
      release("1.0.0-rc.1", "2026-12-01"),
      release("1.0.0", "2026-12-01"),
    ]);
    expect(sorted.map((item) => item.version)).toEqual([
      "1.0.0",
      "1.0.0-rc.1",
      "0.10.1",
      "0.10.0",
      "0.9.0",
    ]);
    expect(compareVersions("0.10.0", "0.9.0")).toBeGreaterThan(0);
  });

  it("shows a chip for All and for each area that has an entry, in chip order", () => {
    expect(areaChips(sampleReleases).map((chip) => chip.label)).toEqual([
      "All",
      "Components",
      "Blocks",
      "CLI",
      "Studio",
      "Figma",
    ]);
    const early = [release("0.1.0", "2026-12-01", "cli"), release("0.2.0", "2026-12-02")];
    expect(areaChips(early).map((chip) => chip.label)).toEqual(["All", "Components", "CLI"]);
    expect(areaChips([]).map((chip) => chip.label)).toEqual(["All"]);
  });

  it("keeps only one area's entries and hides releases left with none", () => {
    const cli = filterReleases(sampleReleases, "cli");
    expect(cli.every((item) => item.entries.every((entry) => entry.area === "cli"))).toBe(true);
    expect(cli.map((item) => item.version)).toEqual([
      "0.12.0",
      "0.10.0",
      "0.9.0",
      "0.6.0",
      "0.3.0",
    ]);
    expect(filterReleases(sampleReleases, "all")).toHaveLength(sampleReleases.length);
  });

  it("keeps the breaking note only while a breaking entry is shown", () => {
    const toast = (area: "components" | "figma") =>
      filterReleases(sampleReleases, area).find((item) => item.version === "0.11.0");
    expect(toast("components")?.breaking).toContain("npx kolamui update toast");
    expect(toast("figma")?.breaking).toBeUndefined();
  });

  it("keeps the chosen area in the URL as ?area=", () => {
    const chips = areaChips(sampleReleases);
    expect(areaQuery("cli")).toBe("?area=cli");
    expect(areaQuery("all")).toBe("");
    expect(areaFromQuery("cli", chips)).toBe("cli");
    expect(areaFromQuery("CLI", chips)).toBe("cli");
    expect(areaFromQuery("pricing", chips)).toBe("all");
    expect(areaFromQuery(null, chips)).toBe("all");
    // An area with no entries has no chip, so its query picks nothing.
    expect(areaFromQuery("studio", areaChips([release("0.1.0", "2026-12-01")]))).toBe("all");
  });

  it("shows ten releases at a time and enough pages to reach a linked release", () => {
    expect(releasesPerPage).toBe(10);
    expect(sampleReleases.length).toBeGreaterThan(10);
    expect(pageSizeFor(sampleReleases, releaseAnchor("0.12.0"))).toBe(10);
    expect(pageSizeFor(sampleReleases, releaseAnchor("0.1.0"))).toBe(20);
    expect(pageSizeFor(sampleReleases, "nothing")).toBe(10);
  });

  it("gives each release an anchor and reads code and links in an entry", () => {
    expect(releaseAnchor("0.2.0")).toBe("v0.2.0");
    expect(inlineParts("Run `kolam mcp`. See [AI & MCP](/docs/ai-mcp) now.")).toEqual([
      { type: "text", text: "Run " },
      { type: "code", text: "kolam mcp" },
      { type: "text", text: ". See " },
      { type: "link", text: "AI & MCP", href: "/docs/ai-mcp" },
      { type: "text", text: " now." },
    ]);
  });
});
