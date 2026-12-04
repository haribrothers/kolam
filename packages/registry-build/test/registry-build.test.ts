import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRegistry } from "@kolamui/registry";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { inlineStyles } from "../src/inline-styles.ts";
import { writeSourceProject } from "../src/kolam-items.ts";

const uiSrc = fileURLToPath(new URL("../../ui/src/", import.meta.url));
let out: string;
beforeAll(async () => {
  out = await mkdtemp(path.join(tmpdir(), "kolam-registry-build-"));
});
afterAll(async () => {
  await rm(out, { recursive: true, force: true });
});

describe("inlineStyles", () => {
  it("keeps the directive first, merges imports and drops the styles import", () => {
    const component = [
      '"use client";',
      "",
      'import { Separator } from "radix-ui";',
      'import {\n  type Props,\n  styles,\n} from "./styles";',
      "",
      "export function A(props: Props) { return styles(props); }",
    ].join("\n");
    const styles =
      'import { tv } from "tailwind-variants";\n\nexport const styles = tv({});\nexport type Props = {};\n';
    expect(inlineStyles(component, styles)).toBe(
      [
        '"use client";',
        'import { Separator } from "radix-ui";',
        'import { tv } from "tailwind-variants";',
        "",
        "export const styles = tv({});\nexport type Props = {};",
        "",
        "export function A(props: Props) { return styles(props); }",
        "",
      ].join("\n"),
    );
  });
});

describe("Kolam registry build", () => {
  it("turns each component folder into one item with a radix variant", async () => {
    const manifest = await writeSourceProject(uiSrc, out);
    const placeholder = manifest.items.find((item) => item.name === "placeholder");
    expect(placeholder).toMatchObject({
      kind: "component",
      status: "internal",
      primitives: ["base-ui", "radix"],
      files: ["registry/ui/placeholder.tsx"],
      variants: { radix: { files: ["registry/radix/placeholder.tsx"] } },
    });
    expect(placeholder?.packages).toEqual(["@base-ui/react", "radix-ui", "tailwind-variants"]);
    const base = await readFile(path.join(out, "registry/ui/placeholder.tsx"), "utf8");
    expect(base).not.toMatch(/\.\/styles/);
    expect(base).toMatch(/^"use client";/);
    expect(base).toMatch(/@base-ui\/react\/separator/);
    expect(await readFile(path.join(out, "registry/radix/placeholder.tsx"), "utf8")).toMatch(
      /from "radix-ui"/,
    );
  });

  it("emits a primitive-free component as one file with no primitives", async () => {
    const manifest = await writeSourceProject(uiSrc, out);
    const provider = manifest.items.find((item) => item.name === "theme-provider");
    expect(provider).toMatchObject({
      kind: "component",
      files: ["registry/ui/theme-provider.tsx"],
    });
    expect(provider).not.toHaveProperty("primitives");
    expect(provider).not.toHaveProperty("variants");
    const source = await readFile(path.join(out, "registry/ui/theme-provider.tsx"), "utf8");
    expect(source).toMatch(/^"use client";/);
    expect(source).toMatch(/export function ThemeScript/);
  });

  it("keeps internal items out of the public build and in the staging build", async () => {
    const manifest = await writeSourceProject(uiSrc, out);
    const pub = await buildRegistry(manifest, { root: out });
    const staging = await buildRegistry(manifest, { root: out, staging: true });
    expect(pub.items.map((item) => item.name)).not.toContain("placeholder");
    expect(staging.items.map((item) => item.name)).toContain("placeholder");
    expect(staging.index.items.find((item) => item.name === "placeholder")?.status).toBe(
      "internal",
    );
  });
});
