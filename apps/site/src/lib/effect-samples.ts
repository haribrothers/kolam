import { type CodeSource, componentName } from "./live-playground/code.ts";

/**
 * What an effect's playground writes around its controls: sample content and props every copy
 * needs, such as a marquee's screen-reader label. The preview shows the same content.
 */

/** The marquee's sample logos, in the preview and the copied code. */
export const sampleLogos = ["[LOGO 1]", "[LOGO 2]", "[LOGO 3]", "[LOGO 4]", "[LOGO 5]", "[LOGO 6]"];

/** The spotlight card's sample content. */
export const spotlightSample = { title: "Launch week", body: "Follows your theme." };

const extras: Readonly<Record<string, Pick<CodeSource, "fixed" | "children">>> = {
  marquee: {
    fixed: ['label="Customer logos"'],
    children: "{logos.map((logo) => (\n  <Logo key={logo.name} {...logo} />\n))}",
  },
  "spotlight-card": {
    children: `<h3>${spotlightSample.title}</h3>\n<p>${spotlightSample.body}</p>`,
  },
};

/**
 * The code source of an effect's playground. `props` are the effect's props from its page; a
 * control whose prop has no default of its own is always written, so the copy shows what the
 * preview shows.
 */
export function effectCodeSource(
  name: string,
  props: readonly { name: string; default?: string | undefined }[],
): CodeSource {
  return {
    element: componentName(name),
    importFrom: `@/components/ui/${name}`,
    alwaysWrite: props.filter((prop) => prop.default === undefined).map((prop) => prop.name),
    ...extras[name],
  };
}
