import { describe, expect, it } from "vitest";
import {
  contentSecurityPolicy,
  createNonce,
  htmlRoute,
  inlineScripts,
  isPrerendered,
  type PagePolicies,
  pagePolicy,
  policyRoute,
  withNonce,
  withPolicy,
} from "./content-security-policy";

const policies: PagePolicies = {
  always: ["sha256-theme"],
  pages: {
    "/": ["sha256-home"],
    "/docs": ["sha256-docs", "sha256-theme"],
    "/playground": ["sha256-playground"],
    "/_not-found": ["sha256-missing"],
    "/_global-error": ["sha256-error"],
  },
  bundlerOrigin: "https://2-19-8-sandpack.codesandbox.io",
};

const scriptSources = (policy: string) =>
  /(?:^|; )script-src ([^;]*)/.exec(policy)?.[1]?.split(" ") ?? [];

describe("NFR-SEC-05 Content Security Policy on the site", () => {
  it("allows scripts from the site, by hash or by the request's nonce, never any inline script", () => {
    const policy = contentSecurityPolicy({ scriptHashes: ["sha256-a", "sha256-a"], nonce: "n0" });
    expect(scriptSources(policy)).toEqual(["'self'", "'sha256-a'", "'nonce-n0'"]);
    expect(scriptSources(policy)).not.toContain("'unsafe-inline'");
    expect(scriptSources(policy)).not.toContain("'unsafe-eval'");
    expect(policy).toContain("default-src 'self'");
    expect(policy).toContain("connect-src 'self'");
    expect(policy).toContain("frame-ancestors 'self'");
    expect(policy).toContain("base-uri 'self'");
    expect(policy).toContain("object-src 'none'");
  });

  it("gives each page its own scripts' hashes and the theme script's", () => {
    expect(scriptSources(pagePolicy(policies, "/docs", 200, "n0"))).toEqual([
      "'self'",
      "'sha256-theme'",
      "'sha256-docs'",
      "'nonce-n0'",
    ]);
    expect(scriptSources(pagePolicy(policies, "/docs/", 200))).toContain("'sha256-docs'");
    expect(scriptSources(pagePolicy(policies, "/", 200))).toContain("'sha256-home'");
    // A page rendered on request has no build hashes: its scripts carry the nonce.
    expect(scriptSources(pagePolicy(policies, "/preview/button", 200, "n1"))).toEqual([
      "'self'",
      "'sha256-theme'",
      "'nonce-n1'",
    ]);
  });

  it("answers a missing page and a server error with their own pages' scripts", () => {
    expect(policyRoute("/no-such-page", 404)).toBe("/_not-found");
    expect(policyRoute("/docs", 500)).toBe("/_global-error");
    expect(scriptSources(pagePolicy(policies, "/no-such-page", 404))).toContain("'sha256-missing'");
  });

  it("lets only the playground frame the bundler and post to StackBlitz", () => {
    const playground = pagePolicy(policies, "/playground", 200);
    expect(playground).toContain("frame-src https://2-19-8-sandpack.codesandbox.io;");
    expect(playground).toContain("form-action 'self' https://stackblitz.com;");
    const docs = pagePolicy(policies, "/docs", 200);
    expect(docs).toContain("frame-src 'self';");
    expect(docs).toContain("form-action 'self';");
  });

  it("lets only the Type page load Google's font stylesheets and files", () => {
    const type = pagePolicy(policies, "/type", 200);
    expect(type).toContain("style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;");
    expect(type).toContain("font-src 'self' data: https://fonts.gstatic.com;");
    expect(pagePolicy(policies, "/type/", 200)).toContain("https://fonts.gstatic.com");
    for (const route of ["/", "/docs", "/docs/typography", "/looks", "/playground", "/types"]) {
      const policy = pagePolicy(policies, route, 200);
      expect(policy, route).not.toContain("fonts.googleapis.com");
      expect(policy, route).not.toContain("fonts.gstatic.com");
      expect(policy, route).toContain("font-src 'self' data:;");
    }
  });

  it("finds every inline script that runs, and leaves out scripts with src and JSON data", () => {
    const html = [
      "<head><script>a()</script>",
      '<script src="/x.js" async=""></script>',
      '<script type="application/ld+json">{"@type":"WebSite"}</script>',
      '<script id="_R_">self.__next_f.push([1,"x"])</script>',
      '<script type="module">b()</script>',
      "<script>\n</script></head>",
    ].join("");
    expect(inlineScripts(html)).toEqual(["a()", 'self.__next_f.push([1,"x"])', "b()", "\n"]);
  });

  it("names a prerendered page by the route it answers", () => {
    expect(htmlRoute("index.html")).toBe("/");
    expect(htmlRoute("docs.html")).toBe("/docs");
    expect(htmlRoute("docs/components/button.html")).toBe("/docs/components/button");
    expect(htmlRoute("(site)/themes.html")).toBe("/themes");
    expect(htmlRoute("_not-found.html")).toBe("/_not-found");
  });

  it("hands the app the nonce in the request, a new one each time", async () => {
    const first = createNonce();
    expect(first).toMatch(/^[A-Za-z0-9+/]{22}==$/);
    expect(createNonce()).not.toBe(first);
    const request = withNonce(new Request("https://kolamui.com/preview/button"), first);
    expect(request.headers.get("content-security-policy")).toBe(`script-src 'nonce-${first}'`);
  });

  it("gives prerendered pages no nonce, and never passes on a nonce the visitor sent", () => {
    expect(isPrerendered(policies, "/docs")).toBe(true);
    expect(isPrerendered(policies, "/docs/")).toBe(true);
    expect(isPrerendered(policies, "/preview/button")).toBe(false);
    expect(isPrerendered(policies, "/_not-found")).toBe(false);
    const sent = new Request("https://kolamui.com/docs", {
      headers: { "Content-Security-Policy": "script-src 'nonce-mine'" },
    });
    expect(withNonce(sent, undefined).headers.get("content-security-policy")).toBeNull();
    expect(withNonce(sent, "n2").headers.get("content-security-policy")).toBe(
      "script-src 'nonce-n2'",
    );
    expect(scriptSources(pagePolicy(policies, "/docs", 200))).not.toContainEqual(
      expect.stringMatching(/^'nonce-/),
    );
  });

  it("adds the policy to HTML responses only", async () => {
    const html = withPolicy(
      new Response("<p>hi</p>", { headers: { "Content-Type": "text/html; charset=utf-8" } }),
      policies,
      "/docs",
      "n0",
    );
    expect(html.headers.get("content-security-policy")).toContain("'sha256-docs'");
    expect(await html.text()).toBe("<p>hi</p>");
    const json = withPolicy(Response.json({ ok: true }), policies, "/r/index.json", "n0");
    expect(json.headers.get("content-security-policy")).toBeNull();
  });
});
