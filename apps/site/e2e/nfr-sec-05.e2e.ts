import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";
import { inlineScripts, type PagePolicies } from "../src/lib/content-security-policy";
import { openPlayground, previewShows } from "./support/playground";

// Every page the build prerendered, as the Worker's policy lists them, plus the pages Next.js
// renders on request.
const policies = JSON.parse(
  await readFile(new URL("../.open-next/content-security-policy.json", import.meta.url), "utf8"),
) as PagePolicies;
const prerendered = Object.keys(policies.pages).filter((route) => !route.startsWith("/_"));
const onRequest = [
  "/preview/button",
  "/preview/button?view=states",
  "/preview/dialog?example=all-variants",
  "/preview/themes",
  "/preview/hero-01",
  "/preview/data-table-01",
];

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
    for (const route of [...prerendered, ...onRequest, "/no-such-page"]) {
      const response = await request.get(route);
      const policy = response.headers()["content-security-policy"] ?? "";
      const allowed = scriptSources(policy);
      expect(allowed, route).not.toContain("'unsafe-inline'");
      expect(allowed, route).not.toContain("'unsafe-eval'");
      expect(policy, route).toContain("object-src 'none'");
      const html = await response.text();
      const nonce = allowed.find((source) => source.startsWith("'nonce-"))?.slice(7, -1);
      // A prerendered page runs by its hashes alone; others may also use the request's nonce.
      expect(nonce === undefined, route).toBe(prerendered.includes(route));
      for (const script of inlineScripts(html)) {
        const tag = html
          .slice(0, html.indexOf(`>${script}</script>`))
          .split("<script")
          .pop();
        const carriesNonce = nonce !== undefined && (tag ?? "").includes(`nonce="${nonce}"`);
        const listed = allowed.includes(`'${sha256(script)}'`);
        expect(listed || carriesNonce, `${route}: ${script.slice(0, 60)}`).toBe(true);
      }
    }
  });

  test("each response gets its own nonce", async ({ request }) => {
    const first = (await request.get("/preview/button")).headers()["content-security-policy"];
    const second = (await request.get("/preview/button")).headers()["content-security-policy"];
    expect(first).toMatch(/'nonce-[^']+'/);
    expect(first).not.toBe(second);
  });

  test("files and the registry are served without a page policy", async ({ request }) => {
    const index = await request.get("/r/index.json");
    expect(index.headers()["content-security-policy"]).toBeUndefined();
  });

  const pages = [...prerendered, ...onRequest];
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
