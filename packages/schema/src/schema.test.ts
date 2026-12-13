import { describe, expect, it } from "vitest";
import {
  jsonSchemas,
  kolamJson,
  kolamLock,
  registryIndex,
  registryItem,
  registryManifest,
} from "./index";

const hash = `sha256-${"A".repeat(43)}=`;

describe("kolam.json", () => {
  it("needs only tailwind.css and fills in the defaults", () => {
    const config = kolamJson.parse({ tailwind: { css: "src/app/globals.css" } });
    expect(config).toMatchObject({
      style: "flat",
      primitives: "base-ui",
      theme: "kolam",
      radius: "md",
      density: "default",
      iconLibrary: "lucide",
      allowPreview: true,
      reportThemeUsage: false,
      tailwind: { css: "src/app/globals.css", prefix: "" },
      aliases: { ui: "@/components/ui", lib: "@/lib", hooks: "@/hooks", public: "public" },
      mcp: { allowRemoteSources: false },
    });
  });

  it("refuses a file without tailwind.css", () => {
    expect(kolamJson.safeParse({}).success).toBe(false);
  });

  it("accepts studio and local themes but not other values", () => {
    const base = { tailwind: { css: "a.css" } };
    expect(kolamJson.safeParse({ ...base, theme: "studio:abc_123" }).success).toBe(true);
    expect(kolamJson.safeParse({ ...base, theme: "local:brand" }).success).toBe(true);
    expect(kolamJson.safeParse({ ...base, theme: "Studio Theme" }).success).toBe(false);
  });

  it("US-TOK-26 keeps a seed's heading font and its Indian script fallbacks setting", () => {
    const seed = {
      accent: "#E0502A",
      neutral: "stone",
      primary: "neutral",
      radius: "md",
      font: { heading: "Fraunces", sans: "Inter", mono: "JetBrains Mono" },
      indic: "off",
    };
    const base = { tailwind: { css: "a.css" }, theme: "local:custom" };
    expect(kolamJson.parse({ ...base, themeSeed: seed }).themeSeed).toEqual(seed);
    const maybe = { ...base, themeSeed: { ...seed, indic: "maybe" } };
    expect(kolamJson.safeParse(maybe).success).toBe(false);
  });

  it("needs an index for a registry template with {version}", () => {
    const base = { tailwind: { css: "a.css" } };
    const withoutIndex = kolamJson.safeParse({
      ...base,
      registries: { "@acme": "https://acme.example/r/{name}/{version}.json" },
    });
    expect(withoutIndex.success).toBe(false);
    const withIndex = kolamJson.safeParse({
      ...base,
      registries: {
        "@acme": {
          url: "https://acme.example/r/{name}/{version}.json",
          index: "https://acme.example/r/index.json",
          // biome-ignore lint/suspicious/noTemplateCurlyInString: kolam.json expands ${VAR} itself.
          headers: { Authorization: "Bearer ${ACME_TOKEN}" },
        },
      },
    });
    expect(withIndex.success).toBe(true);
  });

  it("accepts ai settings", () => {
    const base = { tailwind: { css: "a.css" } };
    expect(kolamJson.safeParse({ ...base, ai: false }).success).toBe(true);
    expect(kolamJson.safeParse({ ...base, ai: { tools: ["cursor", "zed"] } }).success).toBe(true);
    expect(kolamJson.safeParse({ ...base, ai: { tools: ["unknown"] } }).success).toBe(false);
  });
});

describe("US-MOT-15 kolam.json motion.scheme", () => {
  const base = { tailwind: { css: "a.css" } };

  it("defaults to standard and keeps reducedMotion's default", () => {
    expect(kolamJson.parse(base).motion).toEqual({ reducedMotion: "user", scheme: "standard" });
    expect(kolamJson.parse({ ...base, motion: { reducedMotion: "never" } }).motion).toEqual({
      reducedMotion: "never",
      scheme: "standard",
    });
  });

  it("accepts the five schemes and nothing else", () => {
    for (const scheme of ["standard", "expressive", "calm", "snappy", "productive"]) {
      expect(kolamJson.safeParse({ ...base, motion: { scheme } }).success, scheme).toBe(true);
    }
    expect(kolamJson.safeParse({ ...base, motion: { scheme: "wild" } }).success).toBe(false);
  });
});

describe("kolam.lock", () => {
  it("accepts locked items with hashed files", () => {
    const lock = {
      lockfileVersion: 1,
      items: {
        button: {
          version: "1.4.0",
          registry: "kolam",
          status: "stable",
          primitives: "base-ui",
          files: { "components/ui/button.tsx": hash },
        },
      },
    };
    expect(kolamLock.parse(lock)).toEqual(lock);
  });

  it("refuses an unknown lockfile version and bad hashes", () => {
    expect(kolamLock.safeParse({ lockfileVersion: 2, items: {} }).success).toBe(false);
    expect(
      kolamLock.safeParse({
        lockfileVersion: 1,
        items: { a: { version: "1.0.0", registry: "kolam", files: { "a.tsx": "md5-x" } } },
      }).success,
    ).toBe(false);
  });
});

describe("kolam-registry.json", () => {
  const item = { name: "data-card", kind: "component", version: "1.2.0", title: "Data card" };

  it("accepts a manifest with files, globs and targets", () => {
    const manifest = registryManifest.parse({
      name: "acme",
      kolam: ">=1.4",
      items: [
        {
          ...item,
          primitives: ["base-ui", "radix"],
          uses: ["card", "@acme/badge"],
          files: ["registry/ui/data-card.tsx", { path: "registry/hooks/x.ts", target: "hooks" }],
        },
        {
          name: "acme-theme",
          kind: "theme",
          version: "1.0.0",
          title: "Acme",
          tokens: { light: {} },
        },
      ],
    });
    expect(manifest.items).toHaveLength(2);
  });

  it("refuses duplicate names, the reserved name index and invalid versions", () => {
    const files = ["a.tsx"];
    expect(
      registryManifest.safeParse({
        name: "acme",
        items: [
          { ...item, files },
          { ...item, files },
        ],
      }).success,
    ).toBe(false);
    expect(
      registryManifest.safeParse({ name: "acme", items: [{ ...item, name: "index", files }] })
        .success,
    ).toBe(false);
    expect(
      registryManifest.safeParse({ name: "acme", items: [{ ...item, version: "1.2", files }] })
        .success,
    ).toBe(false);
  });

  it("needs files for everything except themes", () => {
    expect(registryManifest.safeParse({ name: "acme", items: [item] }).success).toBe(false);
  });
});

describe("built registry item", () => {
  it("accepts an item with primitive variants and defaults its status to stable", () => {
    const file = { path: "x.tsx", target: "ui", content: "export {}", sha256: hash };
    const parsed = registryItem.parse({
      name: "x",
      kind: "component",
      version: "0.1.0",
      title: "X",
      primitives: ["base-ui", "radix"],
      files: [file],
      variants: { radix: { files: [file] } },
    });
    expect(parsed.status).toBe("stable");
  });

  it("accepts an index", () => {
    expect(
      registryIndex.safeParse({
        name: "kolam",
        items: [{ name: "x", kind: "component", version: "0.1.0", title: "X", status: "internal" }],
      }).success,
    ).toBe(true);
  });
});

describe("US-CLI-23", () => {
  const base = { tailwind: { css: "a.css" } };

  it("refuses a registry over plain http, except on localhost", () => {
    const plain = kolamJson.safeParse({
      ...base,
      registries: { "@acme": "http://design.acme.example/r/{name}.json" },
    });
    expect(plain.success).toBe(false);
    expect(plain.error?.issues[0]?.message).toBe(
      "Use an https URL (http is allowed only for localhost).",
    );
    const plainIndex = kolamJson.safeParse({
      ...base,
      registries: {
        "@acme": {
          url: "https://acme.example/r/{name}/{version}.json",
          index: "http://acme.example/r/index.json",
        },
      },
    });
    expect(plainIndex.success).toBe(false);
    for (const host of ["localhost:4400", "127.0.0.1:8080"]) {
      expect(
        kolamJson.safeParse({ ...base, registries: { "@acme": `http://${host}/r/{name}.json` } })
          .success,
      ).toBe(true);
    }
  });
});

describe("US-CLI-45", () => {
  it("keeps deprecatedBy on index entries", () => {
    const parsed = registryIndex.parse({
      name: "acme",
      items: [
        {
          name: "calendar-01",
          kind: "block",
          version: "1.2.0",
          title: "Calendar",
          status: "deprecated",
          deprecatedBy: "calendar-02",
        },
      ],
    });
    expect(parsed.items[0]?.deprecatedBy).toBe("calendar-02");
  });
});

describe("US-MOT-17 items of kind effect", () => {
  const effect = {
    name: "ripple",
    kind: "effect",
    version: "0.1.0",
    title: "Ripple",
    targets: ["button"],
    reducedMotion: "No ripple plays.",
  };

  it("accepts an effect with its targets, reduced-motion form and engines in a manifest", () => {
    const manifest = registryManifest.parse({
      name: "acme",
      items: [{ ...effect, engines: ["chromium"], files: ["registry/effects/ripple.ts"] }],
    });
    expect(manifest.items[0]).toMatchObject({
      kind: "effect",
      targets: ["button"],
      reducedMotion: "No ripple plays.",
      engines: ["chromium"],
    });
  });

  it("keeps the fields on a built item", () => {
    const file = { path: "ripple.ts", target: "lib", content: "export {}", sha256: hash };
    const parsed = registryItem.parse({ ...effect, files: [file] });
    expect(parsed).toMatchObject({ targets: ["button"], reducedMotion: "No ripple plays." });
  });

  it("refuses a target that is not a data-slot name, an empty sentence and an unknown engine", () => {
    const files = ["registry/effects/ripple.ts"];
    const parse = (extra: Record<string, unknown>) =>
      registryManifest.safeParse({ name: "acme", items: [{ ...effect, files, ...extra }] }).success;
    expect(parse({})).toBe(true);
    expect(parse({ targets: ['[data-slot="button"]'] })).toBe(false);
    expect(parse({ targets: [] })).toBe(false);
    expect(parse({ reducedMotion: "  " })).toBe(false);
    expect(parse({ engines: ["blink"] })).toBe(false);
  });
});

describe("JSON Schemas", () => {
  it("generates one schema per file format", () => {
    const schemas = jsonSchemas();
    expect(Object.keys(schemas).sort()).toEqual([
      "kolam-lock.schema.json",
      "kolam-registry.schema.json",
      "kolam.schema.json",
      "registry-index.schema.json",
      "registry-item.schema.json",
    ]);
    expect(schemas["kolam.schema.json"]).toMatchObject({ type: "object", required: ["tailwind"] });
  });
});
