import { describe, expect, it } from "vitest";
import {
  contentSecurityPolicy,
  framePolicy,
  htmlRoute,
  inlineScripts,
  pagePolicy,
} from "./content-security-policy";

const bundler = "https://2-19-8-sandpack.codesandbox.io";

const scriptSources = (policy: string) =>
  /(?:^|; )script-src ([^;]*)/.exec(policy)?.[1]?.split(" ") ?? [];

describe("NFR-SEC-05 Content Security Policy on the site", () => {
  it("allows scripts from the site and by hash, never any inline script", () => {
    const policy = contentSecurityPolicy({ scriptHashes: ["sha256-a", "sha256-a"] });
    expect(scriptSources(policy)).toEqual(["'self'", "'sha256-a'"]);
    expect(policy).toContain("default-src 'self'");
    expect(policy).toContain("connect-src 'self'");
    expect(policy).toContain("base-uri 'self'");
    expect(policy).toContain("object-src 'none'");
    // A page can't say this about itself, so a header does.
    expect(policy).not.toContain("frame-ancestors");
    expect(framePolicy).toBe("frame-ancestors 'self'");
  });

  it("lets only the playground frame the bundler and post to StackBlitz", () => {
    const playground = pagePolicy("/playground", [], bundler);
    expect(playground).toContain("frame-src https://2-19-8-sandpack.codesandbox.io;");
    expect(playground).toContain("form-action 'self' https://stackblitz.com;");
    const docs = pagePolicy("/docs", [], bundler);
    expect(docs).toContain("frame-src 'self';");
    expect(docs).toContain("form-action 'self';");
  });

  it("lets only the Type page load Google's font stylesheets and files", () => {
    const type = pagePolicy("/type", [], bundler);
    expect(type).toContain("style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;");
    expect(type).toContain("font-src 'self' data: https://fonts.gstatic.com;");
    for (const route of ["/", "/docs", "/docs/typography", "/looks", "/playground", "/types"]) {
      const policy = pagePolicy(route, [], bundler);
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

  it("names a built page by the route it answers", () => {
    expect(htmlRoute("index.html")).toBe("/");
    expect(htmlRoute("docs.html")).toBe("/docs");
    expect(htmlRoute("docs/components/button.html")).toBe("/docs/components/button");
    expect(htmlRoute("_not-found.html")).toBe("/_not-found");
  });
});
