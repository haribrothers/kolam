import type { PlaygroundItem } from "./sandbox.ts";

/**
 * Small registry items shaped like the built ones, for the playground's unit tests: the starter
 * components with Radix variants, what they use, and a few to add.
 */

const component = (
  name: string,
  options: {
    uses?: string[];
    packages?: string[];
    radix?: boolean;
    pro?: boolean;
    title?: string;
  } = {},
): PlaygroundItem => ({
  name,
  kind: "component",
  title: options.title ?? name[0]?.toUpperCase() + name.slice(1),
  ...(options.pro ? { pro: true } : {}),
  packages: options.packages ?? [],
  primitivePackages: { "base-ui": ["@base-ui/react"], radix: ["radix-ui"] },
  uses: options.uses ?? [],
  files: [{ path: `${name}.tsx`, target: "ui", content: `// ${name}: Base UI\n` }],
  ...(options.radix === false
    ? {}
    : {
        variants: {
          radix: { files: [{ path: `${name}.tsx`, target: "ui", content: `// ${name}: Radix\n` }] },
        },
      }),
});

export const fixtureItems: Record<string, PlaygroundItem> = {
  button: component("button", { packages: ["class-variance-authority"] }),
  dialog: component("dialog", { uses: ["button", "drawer"] }),
  drawer: component("drawer"),
  field: component("field", { uses: ["label"] }),
  input: component("input"),
  label: component("label", { radix: false }),
  "alert-dialog": component("alert-dialog", { uses: ["button", "dialog"], title: "Alert dialog" }),
  "date-picker": component("date-picker", { uses: ["calendar"], title: "Date picker" }),
  calendar: component("calendar", { packages: ["date-fns"] }),
  "pro-chart": component("pro-chart", { pro: true, title: "Pro chart" }),
};

export async function loadFixture(name: string): Promise<PlaygroundItem> {
  const item = fixtureItems[name];
  if (!item) throw new Error(`No item ${name}`);
  return item;
}

/** A globals.css as the playground writes it, around a theme block like `kolam init`'s. */
export const fixtureThemeCss = (theme: string, primary: string) =>
  `@import "tailwindcss";\n@import "@fontsource-variable/geist";\n\n/* kolam:theme ${theme} */\n@theme {\n  --color-primary: ${primary};\n}\n/* kolam:theme end */\n`;
