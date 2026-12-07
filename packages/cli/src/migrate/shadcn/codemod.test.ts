import { describe, expect, it } from "vitest";
import { exportedNames, resolveSpecifier, rewriteImports } from "./codemod";

const paths = { "@/*": ["./*"] };
const sonner = {
  from: "components/ui/sonner",
  to: "components/ui/toast",
  exports: {},
  provides: new Set(["Toaster", "toast"]),
  kolam: "toast",
};
const empty = {
  from: "components/ui/empty",
  to: "components/ui/empty-state",
  exports: { Empty: "EmptyState" },
  provides: new Set(["EmptyState"]),
  kolam: "empty-state",
};

describe("US-CLI-39", () => {
  it("resolves alias and relative import paths to project files", () => {
    expect(resolveSpecifier("@/components/ui/sonner", "app/layout.tsx", paths)).toBe(
      "components/ui/sonner",
    );
    expect(resolveSpecifier("./ui/sonner", "components/settings.tsx", paths)).toBe(
      "components/ui/sonner",
    );
    expect(resolveSpecifier("react", "app/page.tsx", paths)).toBeNull();
  });

  it("rewrites the path and renames identifiers everywhere, keeping the formatting", async () => {
    const page = [
      'import { Toaster } from "@/components/ui/sonner"',
      'import { Empty } from "@/components/ui/empty"',
      "",
      "// Shown when nothing has been sent yet.",
      "export function Inbox() {",
      "  return (",
      '    <Empty   title="No messages">',
      "      <Toaster />",
      "    </Empty>",
      "  )",
      "}",
      "",
    ].join("\n");
    const relative =
      'import { Toaster as Notices } from "./ui/sonner";\nimport { Empty as Blank } from "./ui/empty";\nexport const X = [Notices, Blank];\n';
    const result = await rewriteImports({
      files: new Map([
        ["app/page.tsx", page],
        ["components/settings.tsx", relative],
      ]),
      paths,
      modules: [sonner, empty],
      packages: [],
      themeAttribute: false,
    });
    expect(result.changed.get("app/page.tsx")).toBe(
      page
        .replace("@/components/ui/sonner", "@/components/ui/toast")
        .replace("@/components/ui/empty", "@/components/ui/empty-state")
        .replaceAll("Empty", "EmptyState"),
    );
    expect(result.changed.get("components/settings.tsx")).toBe(
      'import { Toaster as Notices } from "./ui/toast";\nimport { EmptyState as Blank } from "./ui/empty-state";\nexport const X = [Notices, Blank];\n',
    );
    expect(result.missing).toEqual([]);
  });

  it("reports names the Kolam file lacks and moves package imports it provides", async () => {
    const layout = [
      'import { toast } from "sonner";',
      'import { Toaster as Sonner, type ToasterProps } from "sonner";',
      'import { buttonVariants } from "@/components/ui/button";',
      "",
    ].join("\n");
    const result = await rewriteImports({
      files: new Map([["app/layout.tsx", layout]]),
      paths,
      modules: [
        {
          from: "components/ui/button",
          to: "components/ui/button",
          exports: {},
          provides: new Set(["Button"]),
          kolam: "button",
        },
      ],
      packages: [
        {
          name: "sonner",
          specifier: "@/components/ui/toast",
          provides: new Set(["toast", "Toaster"]),
          kolam: "toast",
        },
      ],
      themeAttribute: false,
    });
    expect(result.changed.get("app/layout.tsx")).toContain(
      'import { toast } from "@/components/ui/toast";',
    );
    expect(result.changed.get("app/layout.tsx")).toContain(
      'import { Toaster as Sonner, type ToasterProps } from "sonner";',
    );
    expect(result.missing).toEqual([
      { file: "app/layout.tsx", name: "buttonVariants", kolam: "button" },
    ]);
    expect(result.kept).toEqual([
      { file: "app/layout.tsx", name: "sonner", names: ["ToasterProps"] },
    ]);
  });

  it("points next-themes at data-mode", async () => {
    const layout =
      '<ThemeProvider attribute="class" defaultTheme="system">{children}</ThemeProvider>';
    const result = await rewriteImports({
      files: new Map([["app/layout.tsx", `const x = ${layout};\n`]]),
      paths,
      modules: [],
      packages: [],
      themeAttribute: true,
    });
    expect(result.changed.get("app/layout.tsx")).toContain('attribute="data-mode"');
  });

  it("reads export names without a type checker", () => {
    expect([
      ...exportedNames(
        "export function Toaster() {}\nexport const toast = 1;\nexport { a as B, type C };\nexport type D = 1;",
      ),
    ]).toEqual(["Toaster", "toast", "D", "B", "C"]);
  });
});
