import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { checkHeldBackHeadings, checkLegal, findPlaceholders } from "./content-check";

const run = promisify(execFile);
const siteRoot = new URL("../../", import.meta.url);
const read = (relative: string) => readFileSync(new URL(relative, siteRoot), "utf8");

/** Runs the check that runs before every site build. */
async function buildCheck(env: Record<string, string>) {
  try {
    const { stdout, stderr } = await run(process.execPath, ["scripts/check-content.ts"], {
      cwd: siteRoot,
      env: { ...process.env, KOLAM_SITE_ENV: "", KOLAM_SHIPPED_PHASE: "", ...env },
    });
    return { code: 0, output: stdout + stderr };
  } catch (error) {
    const failed = error as { code: number; stdout: string; stderr: string };
    return { code: failed.code, output: failed.stdout + failed.stderr };
  }
}

describe("US-SITE-34 terms, privacy policy and licence", () => {
  it("finds placeholders, but not Markdown links in capitals", () => {
    expect(
      findPlaceholders("Contact [SUPPORT EMAIL].\nBy [PLACEHOLDER: the operator].\n[MIT](/x)"),
    ).toEqual([
      { line: 1, text: "[SUPPORT EMAIL]" },
      { line: 2, text: "[PLACEHOLDER: the operator]" },
    ]);
  });

  it("fails a production build on a placeholder, naming the page; staging only warns", () => {
    const pages = [{ file: "content/legal/terms.mdx", source: "---\n---\nRun by [PLACEHOLDER]." }];
    expect(checkLegal(pages, "production").errors).toEqual([
      "content/legal/terms.mdx:3 still has the placeholder [PLACEHOLDER]",
    ]);
    const staging = checkLegal(pages, "staging");
    expect(staging.errors).toEqual([]);
    expect(staging.warnings).toHaveLength(1);
  });

  it("refuses a heading inside content held back for a later phase", () => {
    const files = [
      {
        file: "a.mdx",
        source: "Intro\n\n<WhenShipped phase={5}>\n\n## Waitlist\n\n</WhenShipped>",
      },
    ];
    expect(checkHeldBackHeadings(files).errors).toEqual([
      "a.mdx:5 has a heading inside <WhenShipped>: ## Waitlist",
    ]);
  });

  it("stops the production build while the legal pages hold placeholders", async () => {
    const production = await buildCheck({ KOLAM_SITE_ENV: "production" });
    expect(production.code).toBe(1);
    expect(production.output).toContain("content/legal/terms.mdx");
    expect(production.output).toContain("content/legal/privacy.mdx");
    expect(production.output).toMatch(/still has the placeholder/);
  }, 30_000);

  it("lets the staging build pass with the same placeholders", async () => {
    const staging = await buildCheck({ KOLAM_SITE_ENV: "staging" });
    expect(staging.code).toBe(0);
    expect(staging.output).toContain("ready for a staging build");
  }, 30_000);

  it("shows the repository's MIT licence word for word, and no Pro or Team terms", () => {
    const licence = read("content/legal/licence.mdx");
    const text = /```text\n([\s\S]*?)```/.exec(licence)?.[1] ?? "";
    expect(text.trim()).toBe(read("../../LICENSE").trim());
    expect(licence).toContain("<LicenceFileLink />");
    expect(licence).not.toMatch(/\bPro\b|\bTeam\b/);
  });

  it("lists what the site and CLI collect in the privacy policy", () => {
    const privacy = read("content/legal/privacy.mdx");
    for (const field of ["command", "cliVersion", "durationMs", "exitCode", "anonymousId"]) {
      expect(privacy).toContain(`\`${field}\``);
    }
    expect(privacy).toContain("The site has no analytics");
    // The playground's frame sets these; no other page has another company's cookies.
    expect(privacy).not.toContain("no third-party cookies");
    for (const cookie of ["__cf_bm", "cf_clearance"]) expect(privacy).toContain(cookie);
    // The outside services the security policy lets a page contact.
    for (const service of ["CodeSandbox", "jsDelivr", "StackBlitz", "Google Fonts"]) {
      expect(privacy).toContain(service);
    }
    expect(privacy).toMatch(
      /<WhenShipped phase=\{5\}>[\s\S]*Studio waitlist[\s\S]*<\/WhenShipped>/,
    );
  });
});
