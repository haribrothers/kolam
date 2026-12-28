import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const read = (relative: string) =>
  readFileSync(fileURLToPath(new URL(`../../${relative}`, import.meta.url)), "utf8");
const workflow = read(".github/workflows/ci.yml");

/** The text of one job in the CI workflow, from its key to the next job. */
function job(name: string): string {
  const lines = workflow.split("\n");
  const start = lines.indexOf(`  ${name}:`);
  expect(start, `the ${name} job`).toBeGreaterThan(-1);
  const end = lines.findIndex((line, i) => i > start && /^ {2}[a-z][\w-]*:$/.test(line));
  return lines.slice(start, end === -1 ? undefined : end).join("\n");
}

describe("US-CMP-35 CI runs the token and accessibility checks", () => {
  it("runs pnpm check:tokens on every pull request", () => {
    expect(job("lint")).toContain("pnpm check:tokens");
  });

  it("runs axe over every component demo in light, dark and high contrast", () => {
    expect(job("a11y")).toContain("pnpm check:a11y");
    const a11y = read("apps/site/e2e/components.a11y.ts");
    for (const look of ["mode=light", "mode=dark", "theme=high-contrast"]) {
      expect(a11y).toContain(look);
    }
  });

  it("runs the cross-component system checks with the end-to-end tests", () => {
    expect(job("e2e")).toContain("pnpm test:e2e");
  });

  it("shares out the tests that draw and the others, and leaves out no part of either", () => {
    for (const [name, tests] of [
      ["e2e", "other"],
      ["e2e-drawn", "drawn"],
    ] as const) {
      const shards =
        job(name)
          .match(/shard: \[(.*)\]/)?.[1]
          ?.split(", ") ?? [];
      expect(shards.length).toBeGreaterThan(0);
      expect(shards).toEqual(shards.map((_, i) => `${i + 1}/${shards.length}`));
      expect(job(name)).toContain(`E2E_TESTS: ${tests}`);
      expect(job("check")).toMatch(new RegExp(`^ +${name},$`, "m"));
    }
    // Turborepo hides a variable it isn't told about, and every machine would run every test.
    expect(JSON.parse(read("turbo.json")).tasks["test:e2e"].env).toContain("E2E_TESTS");
  });

  it("leaves out the tests that draw only on a pull request that moves nothing", () => {
    expect(job("e2e-drawn")).toContain(
      "if: needs.changes.outputs.drawn != 'false' || github.event_name != 'pull_request'",
    );
    expect(job("e2e")).not.toContain("if: needs");
    // The other packages' tests are run once, by the job that always runs.
    expect(job("e2e")).not.toContain("--filter=@internal/site ");
    expect(job("e2e-drawn")).toContain("test:e2e --filter=@internal/site --");
    expect(job("changes")).toContain("node scripts/checks/drawn-tests.mjs");
  });
});

describe("US-CMP-36 CI fails a pull request on a visual diff and links the diff", () => {
  const visual = () => job("visual");

  it("runs the visual tests in the image the baselines are made in", () => {
    expect(visual()).toContain("pnpm test:visual");
    expect(visual()).toMatch(/image: mcr\.microsoft\.com\/playwright:v[\d.]+-noble/);
  });

  it("uploads the diffs and the report when the screenshots differ", () => {
    expect(visual()).toMatch(/upload-artifact[\s\S]*if: failure\(\)/);
    expect(visual()).toContain("packages/ui/visual-results");
    expect(visual()).toContain("packages/ui/visual-report");
  });

  it("links the uploaded diffs from the failed check and the run summary", () => {
    expect(visual()).toContain("steps.visual-diffs.outputs.artifact-url");
    expect(visual()).toContain("::error title=Visual diff::");
    expect(visual()).toContain("GITHUB_STEP_SUMMARY");
  });

  it("is one of the jobs the required check waits for", () => {
    expect(job("check")).toMatch(/needs:[\s\S]*\bvisual\b/);
  });
});

describe("NFR-A11Y-07 CI checks touch targets on phone layouts", () => {
  it("runs the touch target check with the accessibility checks", () => {
    expect(job("a11y")).toContain("pnpm check:a11y");
    const config = read("apps/site/playwright.config.ts");
    expect(config).toMatch(/name: "a11y", testMatch: \/\.\*\\\.a11y\\\.ts\//);
    const check = read("apps/site/e2e/touch-targets.a11y.ts");
    expect(check).toContain("width: 375");
    expect(check).toContain("hasTouch: true");
  });
});
