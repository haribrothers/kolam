import { createHash } from "node:crypto";
import { readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { htmlRoute, inlineScripts } from "../src/lib/content-security-policy";
import { openPlayground, previewShows } from "./support/playground";
import { expect, type Page, test } from "./support/test";

// Every page of the static build, and previews whose address asks for more than the defaults.
const out = fileURLToPath(new URL("../out", import.meta.url));
const built = (await readdir(out, { recursive: true }))
  .filter((file) => file.endsWith(".html") && !/^(404|_not-found)\.html$/.test(file))
  .map(htmlRoute);
const withOptions = [
  "/preview/button?view=states",
  "/preview/dialog?example=all-variants",
  "/preview/themes?primitives=radix",
  "/preview/hero-01?mode=dark",
];
/** The policy a page carries, in the tag before its first script. */
const pagePolicy = (html: string) =>
  /<meta http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(
    html.slice(0, html.indexOf("<script")),
  )?.[1] ?? "";

const sha256 = (text: string) => `sha256-${createHash("sha256").update(text).digest("base64")}`;
const scriptSources = (policy: string) =>
  /(?:^|; )script-src ([^;]*)/.exec(policy)?.[1]?.split(" ") ?? [];

/** Records every report of something the policy blocked, in the page and in its frames. */
async function watchViolations(page: Page): Promise<string[]> {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (/Content Security Policy/i.test(message.text())) violations.push(message.text());
  });
  await page.exposeFunction("reportViolation", (text: string) => violations.push(text));
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      const report = (window as unknown as { reportViolation?: (text: string) => void })
        .reportViolation;
      report?.(`${event.violatedDirective} blocked ${event.blockedURI || "inline"}`);
    });
  });
  return violations;
}

test.describe("NFR-SEC-05 Content Security Policy on the site", () => {
  test("every page's policy allows exactly its own inline scripts and no other", async ({
    request,
  }) => {
    test.setTimeout(300_000);
    for (const route of [...built, "/no-such-page"]) {
      const response = await request.get(route);
      expect(response.headers()["content-security-policy"], route).toBe("frame-ancestors 'self'");
      const html = await response.text();
      const policy = pagePolicy(html);
      const allowed = scriptSources(policy);
      expect(allowed, route).not.toContain("'unsafe-inline'");
      expect(allowed, route).not.toContain("'unsafe-eval'");
      expect(policy, route).toContain("object-src 'none'");
      const own = new Set(inlineScripts(html).map((script) => `'${sha256(script)}'`));
      expect(new Set(allowed.filter((source) => source !== "'self'")), route).toEqual(own);
    }
  });

  const pages = [...built, ...withOptions];
  const batches = Array.from({ length: Math.ceil(pages.length / 12) }, (_, index) =>
    pages.slice(index * 12, index * 12 + 12),
  );
  for (const [index, batch] of batches.entries()) {
    test(`pages load with nothing blocked (${index + 1} of ${batches.length})`, async ({
      page,
    }) => {
      test.setTimeout(240_000);
      const violations = await watchViolations(page);
      for (const route of batch) {
        await page.goto(route, { waitUntil: "load" });
        // Preview frames and scripts that load late report within a moment of the load event.
        await page.waitForTimeout(250);
        expect(violations, route).toEqual([]);
      }
    });
  }

  test("the playground runs its sandbox with nothing blocked", async ({ page }) => {
    test.setTimeout(120_000);
    const violations = await watchViolations(page);
    await openPlayground(page);
    await previewShows(page, "Join the waitlist");
    expect(violations).toEqual([]);
  });
});
