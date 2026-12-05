import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { kolamJson, type RegistryItem } from "@kolamui/schema";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  aliasToDirectory,
  buildRegistry,
  fallsBackToBaseUi,
  fetchItem,
  installedPrimitives,
  integrity,
  isKolamError,
  type KolamError,
  readTsconfigPaths,
  resolveRegistry,
  rewriteImports,
  selectPackages,
  stripJsonComments,
  writeItemFiles,
  writeRegistry,
} from "./index";

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "kolam-registry-"));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

async function put(relative: string, content: string) {
  const file = path.join(dir, relative);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, content);
}

async function rejection(promise: Promise<unknown>): Promise<KolamError> {
  try {
    await promise;
  } catch (error) {
    if (isKolamError(error)) return error;
    throw error;
  }
  throw new Error("Expected the promise to reject.");
}

function file(content: string, target = "ui", filePath = "thing.tsx") {
  return { path: filePath, target, content, sha256: integrity(content) };
}

function item(overrides: Partial<RegistryItem> = {}): RegistryItem {
  return {
    name: "thing",
    kind: "component",
    version: "0.1.0",
    title: "Thing",
    status: "stable",
    files: [file("export const base = 1;\n")],
    ...overrides,
  };
}

describe("resolveRegistry", () => {
  it("uses KOLAM_REGISTRY_URL and sends KOLAM_REGISTRY_TOKEN as a bearer token", () => {
    const registry = resolveRegistry({
      env: {
        KOLAM_REGISTRY_URL: "https://staging.example.com/r-staging/",
        KOLAM_REGISTRY_TOKEN: "t0k",
      },
    });
    expect(registry.baseUrl).toBe("https://staging.example.com/r-staging");
    expect(registry.headers.Authorization).toBe("Bearer t0k");
  });

  it("lets options win over the environment", () => {
    const registry = resolveRegistry({
      url: "http://localhost:3000/r",
      env: { KOLAM_REGISTRY_URL: "https://other.example.com/r" },
    });
    expect(registry.baseUrl).toBe("http://localhost:3000/r");
    expect(registry.headers.Authorization).toBeUndefined();
  });

  it("uses Kolam's registry when no URL is set, and sends no token to it", () => {
    expect(resolveRegistry({ env: {} })).toEqual({
      baseUrl: "https://kolamui.com/r",
      headers: { Accept: "application/json" },
    });
    expect(resolveRegistry({ env: { KOLAM_REGISTRY_TOKEN: "staging-only" } }).headers).toEqual({
      Accept: "application/json",
    });
  });

  it("refuses plain http to other hosts", () => {
    expect(() => resolveRegistry({ env: { KOLAM_REGISTRY_URL: "http://example.com/r" } })).toThrow(
      /https/,
    );
  });
});

describe("fetchItem", () => {
  const registry = {
    baseUrl: "https://registry.example.com/r",
    headers: { Accept: "application/json" },
  };
  const respond = (status: number, body?: unknown) => async () =>
    new Response(body === undefined ? null : JSON.stringify(body), { status });

  it("fetches the latest or an exact version and verifies it", async () => {
    const urls: string[] = [];
    const fetch = (async (url: string) => {
      urls.push(url);
      return new Response(JSON.stringify(item()));
    }) as typeof globalThis.fetch;
    await expect(fetchItem(registry, "thing", { fetch })).resolves.toMatchObject({ name: "thing" });
    await fetchItem(registry, "thing", { fetch, version: "0.1.0" });
    expect(urls).toEqual([
      "https://registry.example.com/r/thing.json",
      "https://registry.example.com/r/thing/0.1.0.json",
    ]);
  });

  it.each([
    [401, "E_UNAUTHENTICATED", 3],
    [403, "E_FORBIDDEN", 3],
    [404, "E_NOT_FOUND", 1],
  ])("maps HTTP %i to %s", async (status, code, exitCode) => {
    const error = await rejection(
      fetchItem(registry, "thing", { fetch: respond(status) as typeof globalThis.fetch }),
    );
    expect(error.code).toBe(code);
    expect(error.exitCode).toBe(exitCode);
  });

  it("retries server errors, then reports the registry as unreachable", async () => {
    let calls = 0;
    const fetch = (async () => {
      calls++;
      return new Response(null, { status: 503 });
    }) as typeof globalThis.fetch;
    const error = await rejection(fetchItem(registry, "thing", { fetch, retryDelayMs: 0 }));
    expect(error.code).toBe("E_REGISTRY");
    expect(calls).toBe(3);
  });

  it("refuses something that isn't a valid item", async () => {
    const error = await rejection(
      fetchItem(registry, "thing", { fetch: respond(200, { name: 1 }) as typeof globalThis.fetch }),
    );
    expect(error.code).toBe("E_REGISTRY");
    expect(error.message).toMatch(/valid Kolam item/);
  });

  it("refuses a file whose content doesn't match its sha256", async () => {
    const tampered = item({ files: [{ ...file("a"), content: "b" }] });
    const error = await rejection(
      fetchItem(registry, "thing", { fetch: respond(200, tampered) as typeof globalThis.fetch }),
    );
    expect(error.code).toBe("E_INTEGRITY");
  });
});

describe("buildRegistry", () => {
  const manifest = (items: unknown[]) => ({ name: "acme", kolam: ">=0.0.0", items });
  const component = {
    name: "thing",
    kind: "component",
    version: "0.1.0",
    title: "Thing",
    primitives: ["base-ui", "radix"],
    files: ["registry/ui/thing.tsx"],
    variants: { radix: { files: ["registry/radix/thing.tsx"] } },
  };

  describe("release status", () => {
    const item = (name: string, extra: Record<string, unknown>) => ({
      ...component,
      name,
      primitives: undefined,
      variants: undefined,
      files: ["registry/ui/thing.tsx"],
      ...extra,
    });
    beforeEach(async () => {
      await put("registry/ui/thing.tsx", "export const a = 1;\n");
    });

    it("needs an explicit status in a strict build", async () => {
      const error = await rejection(
        buildRegistry(manifest([item("chart", { version: "1.0.0" })]), {
          root: dir,
          strictStatus: true,
        }),
      );
      expect(error.fields?.map((f) => f.message)).toContain(
        "chart has no status. Set internal, preview, stable or deprecated.",
      );
    });

    it("keeps previews below 1.0.0 and stable items at 1.0.0 or higher", async () => {
      const error = await rejection(
        buildRegistry(
          manifest([
            item("early", { version: "1.2.0", status: "preview" }),
            item("late", { version: "0.9.0", status: "stable" }),
          ]),
          { root: dir },
        ),
      );
      expect(error.fields?.map((f) => f.message)).toEqual([
        "early is a preview at 1.2.0; a preview item stays below 1.0.0.",
        "late is stable at 0.9.0; a stable item is 1.0.0 or higher.",
      ]);
    });

    it("refuses a stable item that uses an internal one and warns when it uses a preview", async () => {
      const error = await rejection(
        buildRegistry(
          manifest([
            item("base", { version: "0.1.0", status: "internal" }),
            item("top", { version: "1.0.0", status: "stable", uses: ["base"] }),
          ]),
          { root: dir },
        ),
      );
      expect(error.fields?.map((f) => f.message)).toEqual([
        "top is stable but uses base, which is internal.",
      ]);
      const result = await buildRegistry(
        manifest([
          item("base", { version: "0.1.0", status: "preview" }),
          item("top", { version: "1.0.0", status: "stable", uses: ["base"] }),
        ]),
        { root: dir },
      );
      expect(result.warnings).toEqual(["top is stable but uses base, which is a preview."]);
    });

    it("lists the internal items a public build leaves out", async () => {
      const result = await buildRegistry(
        manifest([item("secret", { version: "0.1.0", status: "internal" })]),
        { root: dir },
      );
      expect(result.skipped).toEqual(["secret"]);
      expect(result.index.items).toEqual([]);
    });
  });

  it("hashes files, applies the target rules and writes latest, versioned and index files", async () => {
    await put("registry/ui/thing.tsx", "export const base = 1;\n");
    await put("registry/radix/thing.tsx", "export const radix = 1;\n");
    await put("registry/hooks/use-thing.ts", "export function useThing() {}\n");
    await put("registry/blocks/hero/page.tsx", "export default 1;\n");
    await put("registry/blocks/hero/parts/title.tsx", "export default 2;\n");
    const result = await buildRegistry(
      manifest([
        { ...component, files: [...component.files, "registry/hooks/use-thing.ts"] },
        {
          name: "hero",
          kind: "block",
          version: "0.1.0",
          title: "Hero",
          files: ["registry/blocks/hero/**/*"],
        },
      ]),
      { root: dir },
    );
    const thing = result.items[0];
    expect(thing?.files.map((f) => [f.path, f.target])).toEqual([
      ["thing.tsx", "ui"],
      ["use-thing.ts", "hooks"],
    ]);
    expect(thing?.files[0]?.sha256).toBe(integrity("export const base = 1;\n"));
    expect(thing?.variants?.radix?.files[0]?.content).toBe("export const radix = 1;\n");
    expect(thing?.kolam).toBe(">=0.0.0");
    expect(result.items[1]?.files.map((f) => [f.path, f.target])).toEqual([
      ["page.tsx", "components"],
      ["parts/title.tsx", "components"],
    ]);

    const out = path.join(dir, "out");
    const written = await writeRegistry(out, result);
    expect(written).toEqual([
      "thing.json",
      "thing/0.1.0.json",
      "hero.json",
      "hero/0.1.0.json",
      "index.json",
    ]);
    const index = JSON.parse(await readFile(path.join(out, "index.json"), "utf8"));
    expect(index.items.map((i: { name: string }) => i.name)).toEqual(["thing", "hero"]);
  });

  it("leaves internal items out of public builds and keeps them in staging builds", async () => {
    await put("registry/ui/thing.tsx", "x");
    await put("registry/radix/thing.tsx", "y");
    const input = manifest([{ ...component, status: "internal" }]);
    expect((await buildRegistry(input, { root: dir })).items).toEqual([]);
    expect((await buildRegistry(input, { root: dir, staging: true })).items).toHaveLength(1);
  });

  it("collects every problem: missing files, unknown uses, symlinks, secrets and preview versions", async () => {
    await put("registry/ui/thing.tsx", "x");
    await put("registry/radix/thing.tsx", "y");
    await put("outside/real.tsx", "z");
    await symlink(path.join(dir, "outside"), path.join(dir, "registry", "linked"));
    await put("registry/ui/leaky.tsx", `const key = "ghp_${"a".repeat(36)}";`);
    await put("registry/.env", "SECRET=1");
    const error = await rejection(
      buildRegistry(
        manifest([
          { ...component, uses: ["missing"] },
          { name: "a", kind: "lib", version: "0.1.0", title: "A", files: ["registry/lib/nope.ts"] },
          {
            name: "b",
            kind: "lib",
            version: "0.1.0",
            title: "B",
            files: ["registry/linked/real.tsx"],
          },
          {
            name: "c",
            kind: "lib",
            version: "0.1.0",
            title: "C",
            files: ["registry/ui/leaky.tsx"],
          },
          { name: "d", kind: "lib", version: "0.1.0", title: "D", files: ["registry/.env"] },
          {
            name: "e",
            kind: "lib",
            version: "1.0.0",
            status: "preview",
            title: "E",
            files: ["registry/ui/thing.tsx"],
          },
        ]),
        { root: dir },
      ),
    );
    expect(error.code).toBe("E_VALIDATION");
    const messages = error.fields?.map((f) => f.message).join("\n");
    expect(messages).toMatch(/missing isn't an item/);
    expect(messages).toMatch(/nope\.ts doesn't exist/);
    expect(messages).toMatch(/symbolic link/);
    expect(messages).toMatch(/looks like a secret\./);
    expect(messages).toMatch(/secret file/);
    expect(messages).toMatch(/preview item stays below 1\.0\.0/);
  });

  it("refuses an invalid manifest", async () => {
    const error = await rejection(buildRegistry({ name: "Acme", items: [] }, { root: dir }));
    expect(error.code).toBe("E_VALIDATION");
  });
});

describe("writeItemFiles", () => {
  const config = kolamJson.parse({ tailwind: { css: "src/app/globals.css" } });

  beforeEach(async () => {
    await put(
      "tsconfig.json",
      `{
        // comments and trailing commas are allowed
        "compilerOptions": { "paths": { "@/*": ["./src/*"], }, },
      }`,
    );
  });

  it("writes the default files under the aliases resolved through tsconfig paths", async () => {
    const written = await writeItemFiles(
      item({
        files: [
          file('import { cn } from "@/lib/utils";\nexport const base = 1;\n'),
          file("export function useThing() {}\n", "hooks", "use-thing.ts"),
        ],
      }),
      dir,
      { ...config, aliases: { ...config.aliases, lib: "@/shared/lib" } },
    );
    expect(written).toEqual([
      { path: "src/components/ui/thing.tsx", status: "written" },
      { path: "src/hooks/use-thing.ts", status: "written" },
    ]);
    expect(await readFile(path.join(dir, "src/components/ui/thing.tsx"), "utf8")).toContain(
      'from "@/shared/lib/utils"',
    );
  });

  it("writes the radix variant when the project uses radix", async () => {
    await writeItemFiles(
      item({ variants: { radix: { files: [file("export const radix = 1;\n")] } } }),
      dir,
      { ...config, primitives: "radix" },
    );
    expect(await readFile(path.join(dir, "src/components/ui/thing.tsx"), "utf8")).toContain(
      "radix",
    );
  });

  it.each([
    ["../../../../escape.tsx", "ui"],
    ["../../node_modules/x/index.js", "ui"],
    ["../../../.git/hooks/pre-commit", "ui"],
    ["thing.tsx", "app"],
  ])("refuses %s targeting %s and writes nothing", async (filePath, target) => {
    const error = await rejection(
      writeItemFiles(item({ files: [file("x"), file("x", target, filePath)] }), dir, config),
    );
    expect(error.code).toBe("E_UNSAFE_ITEM");
    await expect(readFile(path.join(dir, "src/components/ui/thing.tsx"))).rejects.toThrow();
  });
});

describe("helpers", () => {
  it("maps aliases to folders", () => {
    const paths = { "@/*": ["src/*"], "~ui": ["app/ui"] };
    expect(aliasToDirectory("@/components/ui", paths)).toBe("src/components/ui");
    expect(aliasToDirectory("~ui", paths)).toBe("app/ui");
    expect(aliasToDirectory("components/ui", {})).toBe("components/ui");
  });

  it("maps an alias for the project root (`@/*` → `./*`) to folders from the root", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "kolam-paths-"));
    await writeFile(
      path.join(root, "tsconfig.json"),
      JSON.stringify({ compilerOptions: { paths: { "@/*": ["./*"] } } }),
    );
    const paths = await readTsconfigPaths(root);
    expect(aliasToDirectory("@/components/ui", paths)).toBe("components/ui");
    expect(aliasToDirectory("@/lib", paths)).toBe("lib");
  });

  it("rewrites only the registry's default aliases", () => {
    const aliases = { components: "~/c", ui: "~/c/ui", lib: "~/l", hooks: "~/h", public: "public" };
    const source = [
      'import { Button } from "@/components/ui/button";',
      'import { Card } from "@/components/card";',
      "import { cn } from '@/lib/utils';",
      'const hook = await import("@/hooks/use-x");',
      'import x from "@/other/thing";',
    ].join("\n");
    expect(rewriteImports(source, { aliases })).toBe(
      [
        'import { Button } from "~/c/ui/button";',
        'import { Card } from "~/c/card";',
        "import { cn } from '~/l/utils';",
        'const hook = await import("~/h/use-x");',
        'import x from "@/other/thing";',
      ].join("\n"),
    );
  });

  it("strips JSON comments without touching strings", () => {
    expect(
      JSON.parse(stripJsonComments('{ "a": "// not a comment", /* x */ "b": [1,], }')),
    ).toEqual({
      a: "// not a comment",
      b: [1],
    });
  });

  it("formats integrity values like subresource integrity", () => {
    expect(integrity("")).toBe("sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=");
  });
});

describe("per-primitive packages", () => {
  const item = {
    name: "select",
    kind: "component",
    version: "1.0.0",
    title: "Select",
    status: "stable",
    primitives: ["base-ui", "radix"],
    packages: ["tailwind-variants"],
    primitivePackages: { "base-ui": ["@base-ui/react"], radix: ["radix-ui"] },
    files: [],
  } as unknown as RegistryItem;
  const baseOnly = {
    ...item,
    name: "combobox",
    primitives: ["base-ui"],
    primitivePackages: { "base-ui": ["@base-ui/react"] },
  } as RegistryItem;

  it("installs only the project's primitive packages", () => {
    expect(selectPackages(item, { primitives: "base-ui" })).toEqual([
      "@base-ui/react",
      "tailwind-variants",
    ]);
    expect(selectPackages(item, { primitives: "radix" })).toEqual([
      "radix-ui",
      "tailwind-variants",
    ]);
  });

  it("falls back to Base UI for an item with no Radix variant", () => {
    expect(installedPrimitives(baseOnly, { primitives: "radix" })).toBe("base-ui");
    expect(fallsBackToBaseUi(baseOnly, { primitives: "radix" })).toBe(true);
    expect(fallsBackToBaseUi(item, { primitives: "radix" })).toBe(false);
    expect(selectPackages(baseOnly, { primitives: "radix" })).toEqual([
      "@base-ui/react",
      "tailwind-variants",
    ]);
  });
});
