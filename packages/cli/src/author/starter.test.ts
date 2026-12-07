import { describe, expect, it } from "vitest";
import { namespaceQuestion } from "../commands/registry-init";
import {
  defaultAnswers,
  namespaceProblem,
  starterFiles,
  starterManifest,
  starterSteps,
} from "./starter";

describe("US-CLI-16", () => {
  it("asks for the namespace, then what you're building, primitives, icons and docs site", () => {
    const steps = starterSteps();
    expect([namespaceQuestion.message, ...steps.map((step) => step.message)]).toEqual([
      "Namespace",
      "What are you building?",
      "Primitives",
      "Icons",
      "Docs site",
    ]);
    expect(namespaceQuestion.placeholder).toBe("@acme");
    expect(steps[0]?.options.map((option) => `${option.label} · ${option.hint}`)).toEqual([
      "Components on Kolam · add to apps that use Kolam",
      "A full kit on Kolam · your own design system",
      "Themes only · colour, type and motion",
    ]);
    expect(steps[1]?.options.map((option) => option.label)).toEqual([
      "Base UI and Radix",
      "Base UI",
      "Radix",
    ]);
    expect(steps[3]?.options.map((option) => option.label)).toEqual(["Yes", "No"]);
  });

  it("explains a namespace that isn't @ and kebab-case, so the prompt can ask again", () => {
    for (const bad of ["acme", "@Acme", "@acme_ui", "@-acme", "@"]) {
      expect(namespaceProblem(bad), bad).toBe(
        "Use @ and lowercase words joined by hyphens, such as @acme.",
      );
    }
    expect(namespaceProblem("@acme")).toBeUndefined();
    expect(namespaceProblem("@acme-ui")).toBeUndefined();
  });

  it("writes 11 files for components on Kolam with both primitives, Lucide and a docs site", async () => {
    const files = await starterFiles(defaultAnswers("@acme"), "1.4.0");
    expect(Object.keys(files)).toEqual([
      ".gitignore",
      "docs/data-card.mdx",
      "kolam-registry.json",
      "kolam.json",
      "package.json",
      "previews/data-card.preview.tsx",
      "README.md",
      "registry/hooks/use-count-up.ts",
      "registry/ui/data-card.tsx",
      "styles/globals.css",
      "tsconfig.json",
    ]);
    expect(files["docs/data-card.mdx"]).toContain("npx kolamui add @acme/data-card");
    const pkg = JSON.parse(files["package.json"] as string);
    expect(pkg.devDependencies.kolamui).toBe("^1.4.0");
    expect(files["package.json"]).not.toContain("@kolamui/ui");
  });

  it("gives a themes-only registry a theme item and no registry/ui folder", async () => {
    const answers = { ...defaultAnswers("@acme"), kind: "themes" as const };
    const files = await starterFiles(answers, "1.4.0");
    expect(Object.keys(files).some((file) => file.startsWith("registry/ui"))).toBe(false);
    const manifest = starterManifest(answers, "1.4.0");
    expect(manifest.items.map((item) => [item.name, item.kind])).toEqual([["acme-theme", "theme"]]);
    expect(files["docs/acme-theme.mdx"]).toContain("# Acme theme");
  });

  it("leaves docs out when the docs site is No, and sets the primitives that were picked", async () => {
    const answers = { ...defaultAnswers("@acme"), docs: false, primitives: "radix" as const };
    const files = await starterFiles(answers, "1.4.0");
    expect(Object.keys(files).some((file) => file.startsWith("docs/"))).toBe(false);
    expect(JSON.parse(files["kolam.json"] as string).primitives).toBe("radix");
    const manifest = starterManifest(answers, "1.4.0");
    expect(manifest.items[0]).toMatchObject({ name: "data-card", primitives: ["radix"] });
    expect("docs" in (manifest.items[0] ?? {})).toBe(false);
  });

  it("adds a block that builds on data-card for a full kit", async () => {
    const answers = { ...defaultAnswers("@acme"), kind: "kit" as const };
    const manifest = starterManifest(answers, "1.4.0");
    expect(manifest.items.map((item) => item.name)).toEqual([
      "data-card",
      "use-count-up",
      "dashboard-01",
      "acme-theme",
    ]);
    const files = await starterFiles(answers, "1.4.0");
    expect(files["registry/blocks/dashboard-01/dashboard-01.tsx"]).toContain(
      'from "@/components/ui/data-card"',
    );
  });
});
