import { describe, expect, it } from "vitest";
import { exportedNames, resolveSpecifier, rewriteImports } from "./codemod";

const paths = { "@/*": ["./*"] };
const sheet = {
  from: "components/ui/sheet",
  to: "components/ui/drawer",
  exports: { Sheet: "Drawer", SheetContent: "DrawerContent", SheetTitle: "DrawerTitle" },
  provides: new Set(["Drawer", "DrawerContent", "DrawerTitle"]),
  kolam: "drawer",
};

describe("US-CLI-39", () => {
  it("resolves alias and relative import paths to project files", () => {
    expect(resolveSpecifier("@/components/ui/sheet", "app/page.tsx", paths)).toBe(
      "components/ui/sheet",
    );
    expect(resolveSpecifier("./ui/sheet", "components/settings.tsx", paths)).toBe(
      "components/ui/sheet",
    );
    expect(resolveSpecifier("react", "app/page.tsx", paths)).toBeNull();
  });

  it("rewrites the path and renames identifiers everywhere, keeping the formatting", async () => {
    const page = [
      'import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"',
      "",
      "// A sheet that opens settings.",
      "export function Settings() {",
      "  return (",
      "    <Sheet   open>",
      "      <SheetContent><SheetTitle>Hi</SheetTitle></SheetContent>",
      "    </Sheet>",
      "  )",
      "}",
      "",
    ].join("\n");
    const relative = 'import { Sheet as Panel } from "./ui/sheet";\nexport const X = Panel;\n';
    const result = await rewriteImports({
      files: new Map([
        ["app/page.tsx", page],
        ["components/settings.tsx", relative],
      ]),
      paths,
      modules: [sheet],
      packages: [],
      themeAttribute: false,
    });
    expect(result.changed.get("app/page.tsx")).toBe(
      page
        .replace("@/components/ui/sheet", "@/components/ui/drawer")
        .replaceAll("SheetContent", "DrawerContent")
        .replaceAll("SheetTitle", "DrawerTitle")
        .replaceAll("Sheet", "Drawer"),
    );
    expect(result.changed.get("components/settings.tsx")).toBe(
      'import { Drawer as Panel } from "./ui/drawer";\nexport const X = Panel;\n',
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
        "export function Drawer() {}\nexport const toast = 1;\nexport { a as B, type C };\nexport type D = 1;",
      ),
    ]).toEqual(["Drawer", "toast", "D", "B", "C"]);
  });
});
