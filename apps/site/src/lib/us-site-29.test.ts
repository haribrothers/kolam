import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { catalogVersions } from "../../scripts/playground-data";
import { pagePolicy } from "./content-security-policy";
import { fixtureItems, fixtureThemeCss, loadFixture } from "./playground/fixtures";
import { buildPlaygroundManifest, type ManifestItem, usesClosure } from "./playground/manifest";
import {
  browserStylesheet,
  fontStylesheetUrl,
  previewFiles,
  previewResources,
  readableError,
} from "./playground/preview";
import {
  buildSandbox,
  fontImports,
  kolamJson,
  resolveItems,
  sortedPaths,
  starterApp,
  themeStylesheet,
} from "./playground/sandbox";
import { sandpackBundlerOrigin } from "./playground/security";
import { parseSavedSandbox } from "./playground/storage";

const versions = {
  react: "^19.2.0",
  "react-dom": "^19.2.0",
  "@tailwindcss/browser": "^4.3.5",
  "@fontsource-variable/geist": "^5.2.8",
  "@base-ui/react": "^1.0.0",
  "class-variance-authority": "^0.7.1",
};

async function starterSandbox() {
  const items = await resolveItems(["button", "dialog", "field", "input"], loadFixture);
  return {
    items,
    sandbox: buildSandbox({
      items,
      primitives: "base-ui",
      theme: "kolam",
      themeCss: fixtureThemeCss("kolam", "#111"),
    }),
  };
}

const manifestItem = (name: string, extra: Partial<ManifestItem> = {}): ManifestItem => ({
  name,
  kind: "component",
  title: name,
  status: "stable",
  ...extra,
});

describe("US-SITE-29 Edit code and see a live preview in the playground", () => {
  it("starts with App.tsx, every starter component and what they use, globals.css and kolam.json", async () => {
    const { sandbox } = await starterSandbox();
    expect(sortedPaths(sandbox.files)).toEqual([
      "App.tsx",
      "components/ui/button.tsx",
      "components/ui/dialog.tsx",
      "components/ui/drawer.tsx",
      "components/ui/field.tsx",
      "components/ui/input.tsx",
      "components/ui/label.tsx",
      "globals.css",
      "kolam.json",
    ]);
    expect(sandbox.files["App.tsx"]).toBe(starterApp);
    expect(starterApp).toContain("Join the waitlist");
    expect(JSON.parse(sandbox.files["kolam.json"] ?? "")).toMatchObject({
      primitives: "base-ui",
      theme: "kolam",
      tailwind: { css: "globals.css" },
      aliases: { ui: "@/components/ui" },
    });
  });

  it("resolves every import of the starter App.tsx to a file in the sandbox", async () => {
    const { sandbox } = await starterSandbox();
    const imports = [...starterApp.matchAll(/from "@\/([^"]+)"/g)].map((match) => match[1]);
    expect(imports.length).toBeGreaterThan(0);
    for (const specifier of imports) expect(sandbox.files).toHaveProperty(`${specifier}.tsx`);
  });

  it("hands the bundler the sandbox's modules, a hidden entry, package.json and the @ alias", async () => {
    const { sandbox, items } = await starterSandbox();
    const files = previewFiles(sandbox, { items, versions, mode: "dark" });
    expect(files["/App.tsx"]?.code).toBe(starterApp);
    expect(files["/components/ui/button.tsx"]).toBeDefined();
    // The stylesheet and kolam.json are not modules; Tailwind compiles globals.css in the page.
    expect(files["/globals.css"]).toBeUndefined();
    expect(files["/kolam.json"]).toBeUndefined();
    const pkg = JSON.parse(files["/package.json"]?.code ?? "");
    expect(pkg.main).toBe("/kolam-preview/index.tsx");
    expect(pkg.dependencies).toMatchObject({
      react: "^19.2.0",
      "react-dom": "^19.2.0",
      "@base-ui/react": "^1.0.0",
      "class-variance-authority": "^0.7.1",
    });
    expect(JSON.parse(files["/tsconfig.json"]?.code ?? "").compilerOptions.paths).toEqual({
      "@/*": ["./*"],
    });
    expect(files["/kolam-preview/settings.ts"]?.code).toContain('export const mode = "dark"');
    expect(files["/kolam-preview/index.tsx"]?.code).toContain("__kolamRoot");
  });

  it("keeps globals.css line numbers when font imports become stylesheets", () => {
    const css = themeStylesheet(
      fixtureThemeCss("kolam", "#111").replace('@import "tailwindcss";\n', ""),
    );
    const browser = browserStylesheet(css);
    expect(browser.split("\n")).toHaveLength(css.split("\n").length);
    expect(browser).toContain('/* @import "@fontsource-variable/geist"; */');
    expect(fontImports(css)).toEqual(["@fontsource-variable/geist"]);
    expect(fontStylesheetUrl("@fontsource-variable/geist", versions)).toBe(
      "https://cdn.jsdelivr.net/npm/@fontsource-variable/geist@5.2.8/index.css",
    );
    expect(fontStylesheetUrl("@fontsource/hind/400.css", {})).toBe(
      "https://cdn.jsdelivr.net/npm/@fontsource/hind/400.css",
    );
  });

  it("loads Tailwind CSS 4's browser build and the theme's fonts in the preview", async () => {
    const { sandbox } = await starterSandbox();
    expect(previewResources(sandbox, versions)).toEqual([
      "https://cdn.jsdelivr.net/npm/@fontsource-variable/geist@5.2.8/index.css",
      "https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4.3.5/dist/index.global.js",
    ]);
  });

  it("reads back only a sandbox from browser storage", async () => {
    const { sandbox } = await starterSandbox();
    expect(parseSavedSandbox(structuredClone(sandbox))).toEqual(sandbox);
    expect(parseSavedSandbox(undefined)).toBeNull();
    expect(parseSavedSandbox({ ...sandbox, primitives: "other" })).toBeNull();
    expect(parseSavedSandbox({ ...sandbox, theme: "../x" })).toBeNull();
    expect(parseSavedSandbox({ ...sandbox, files: { "App.tsx": 1 } })).toBeNull();
  });

  it("is offered when the served registry has every starter component, what they use, and a theme", () => {
    const items = ["button", "dialog", "drawer", "field", "input", "label"].map((name) =>
      manifestItem(name, { uses: fixtureItems[name]?.uses }),
    );
    const themes = [
      { id: "kolam", name: "Kolam" },
      { id: "turmeric", name: "Turmeric" },
    ];
    const staging = buildPlaygroundManifest({
      items: [
        ...items,
        manifestItem("chart", { pro: true }),
        manifestItem("old", { status: "deprecated" }),
      ],
      servedThemes: ["kolam", "turmeric"],
      freeThemes: themes,
      environment: "staging",
      versions: {},
    });
    expect(staging.available).toBe(true);
    expect(staging.registry).toBe("/playground/registry");
    expect(staging.themesPath).toBe("/playground/themes");
    expect(staging.starter).toEqual(["button", "dialog", "field", "input"]);
    expect(staging.components.map((component) => component.name)).not.toContain("chart");
    expect(staging.components.map((component) => component.name)).not.toContain("old");

    // Production reads the public registry, which holds no items until they are released.
    const production = buildPlaygroundManifest({
      items: [],
      servedThemes: [],
      freeThemes: themes,
      environment: "production",
      versions: {},
    });
    expect(production.available).toBe(false);
    expect(production.registry).toBe("/r");

    // A starter component whose `uses` is missing leaves the page out as well.
    const partial = buildPlaygroundManifest({
      items: items.filter((item) => item.name !== "label"),
      servedThemes: ["kolam"],
      freeThemes: themes,
      environment: "production",
      versions: {},
    });
    expect(partial.available).toBe(false);
    expect(usesClosure(["field"], new Map(items.map((item) => [item.name, item])))).toEqual([
      "field",
      "label",
    ]);
  });

  it("allows only the bundler's frame and StackBlitz's form on the playground page", () => {
    const origin = sandpackBundlerOrigin("2.19.8");
    expect(origin).toBe("https://2-19-8-sandpack.codesandbox.io");
    const policies = { always: [], pages: { "/playground": [] }, bundlerOrigin: origin };
    const policy = pagePolicy(policies, "/playground", 200);
    expect(policy).toContain(`frame-src ${origin};`);
    expect(policy).toContain("form-action 'self' https://stackblitz.com");
    expect(policy).toContain("connect-src 'self'");
    expect(policy).toContain("object-src 'none'");
    expect(policy).not.toContain("unsafe-eval");
    // Other pages show only the site's own frames and post only to the site.
    expect(pagePolicy(policies, "/docs", 200)).toContain("frame-src 'self';");
    expect(pagePolicy(policies, "/docs", 200)).toContain("form-action 'self';");
  });

  describe("catalog versions", () => {
    let root: string | undefined;
    afterEach(async () => {
      if (root) await rm(root, { recursive: true, force: true });
    });

    it("lists the workspace catalog as caret ranges, and TypeScript from the root package", async () => {
      root = await mkdtemp(path.join(tmpdir(), "playground-"));
      await mkdir(root, { recursive: true });
      await writeFile(
        path.join(root, "pnpm-workspace.yaml"),
        'packages:\n  - apps/*\ncatalog:\n  react: ~19.2.1\n  "@tailwindcss/browser": ~4.3.5\n  vite: ^7.1.0\nonlyBuiltDependencies:\n  - esbuild\n',
      );
      await writeFile(
        path.join(root, "package.json"),
        JSON.stringify({ devDependencies: { typescript: "~5.9.3" } }),
      );
      expect(await catalogVersions(root)).toEqual({
        react: "^19.2.1",
        "@tailwindcss/browser": "^4.3.5",
        vite: "^7.1.0",
        typescript: "^5.9.3",
      });
    });
  });

  it("shows a compile error the bundler wrapped as the error itself", () => {
    const inner = "SyntaxError: /App.tsx: Expected corresponding JSX closing tag for <h1>. (6:16)";
    expect(
      readableError(
        "TypeError",
        `Cannot assign to read only property 'message' of object '${inner}'`,
      ),
    ).toEqual({
      title: "SyntaxError",
      message: "Expected corresponding JSX closing tag for <h1>. (6:16)",
    });
    expect(readableError("Error", "Out of coffee")).toEqual({
      title: "Error",
      message: "Out of coffee",
    });
  });

  it("writes kolam.json as kolam init does", () => {
    expect(JSON.parse(kolamJson("radix", "peacock"))).toEqual({
      $schema: "https://kolamui.com/schema.json",
      style: "flat",
      primitives: "radix",
      theme: "peacock",
      iconLibrary: "lucide",
      rsc: false,
      tailwind: { css: "globals.css" },
      aliases: { ui: "@/components/ui", lib: "@/lib" },
    });
  });
});
