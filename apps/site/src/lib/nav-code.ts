import type { CodeSource } from "./live-playground/code.ts";
import * as content from "./nav-content.ts";

/**
 * What each navigation and pointer effect's code writes around its controls: the content its
 * playground shows, read from the content the preview itself uses.
 */

type Extra = Partial<CodeSource>;

const quoted = JSON.stringify;
/** A value as code: a list of links reads as one, not as JSON. */
const written = (value: unknown): string =>
  Array.isArray(value)
    ? `[${value.map(written).join(", ")}]`
    : typeof value === "object" && value !== null
      ? `{ ${Object.entries(value)
          .map(([key, part]) => `${key}: ${written(part)}`)
          .join(", ")} }`
      : quoted(value);
const list = (name: string, rows: readonly object[]) =>
  `const ${name} = [\n${rows
    .map(
      (row) =>
        `  { ${Object.entries(row)
          .map(([key, value]) => `${key}: ${written(value)}`)
          .join(", ")} },`,
    )
    .join("\n")}\n]`;
const pick = <T extends object>(rows: readonly T[], ...keys: (keyof T)[]) =>
  rows.map((row) => Object.fromEntries(keys.map((key) => [key, row[key]])));

export const navCode: Readonly<Record<string, Extra>> = {
  "nav-pill": {
    declarations: list("links", pick(content.pages, "label", "href")),
    fixed: ["links={links}"],
  },
  "hide-on-scroll": {
    importFrom: "@/hooks/hide-on-scroll",
    hook: {
      name: "useHideOnScroll",
      component: `export function AppHeader({ children }: { children: React.ReactNode }) {
  const { ref } = options

  return (
    <header ref={ref} className="sticky top-0">
      {children}
    </header>
  )
}`,
    },
  },
  "magnify-bar": {
    declarations: `const items = [\n${content.apps
      .map(
        ({ label, icon, ...app }) =>
          `  { label: ${quoted(label)}, icon: <Icon name=${quoted(icon)} />, ${Object.entries(app)
            .map(([key, value]) => `${key}: ${quoted(value)}`)
            .join(", ")} },`,
      )
      .join("\n")}\n]`,
    fixed: ["items={items}"],
  },
  "logo-light": {
    declarations: `function Seal() {
  return (
    <svg viewBox="${content.seal.viewBox}" fill="currentColor">
      <g fill="none" stroke="currentColor" strokeWidth="9" strokeLinejoin="round">
${content.seal.lines.map((line) => `        <path d="${line}" />`).join("\n")}
      </g>
${content.seal.dots.map(([x, y]) => `      <circle cx="${x}" cy="${y}" r="5.5" />`).join("\n")}
    </svg>
  )
}`,
    fixed: ["svg={<Seal />}", `label=${quoted(content.house.name)}`, 'className="w-60 text-6xl"'],
  },
  "pulli-trail": {
    declarations: `const images = [\n${content.opening.photos.map((one) => `  ${quoted(one)},`).join("\n")}\n]`,
    fixed: ["images={images}"],
  },
  "pulli-reveal": {
    declarations: "",
    fixed: [
      `src=${quoted(content.photo(content.print.image))}`,
      `alt=${quoted(content.print.alt)}`,
      `swapSrc=${quoted(content.photo(content.print.next))}`,
      `swapAlt=${quoted(content.print.nextAlt)}`,
    ],
  },
  "zoom-lens": {
    declarations: "",
    fixed: [
      `src=${quoted(content.photo(content.story.image))}`,
      `alt=${quoted(content.story.alt)}`,
    ],
  },
  "marquee-menu": {
    declarations: list("rows", content.rows),
    fixed: ["items={rows}"],
  },
  "menu-overlay": {
    declarations: list("links", content.sections),
    fixed: ["links={links}", 'current="#rooms"', "logo={<Logo />}"],
  },
};
