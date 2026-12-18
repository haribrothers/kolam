/**
 * The colours a reader can give a colour control in place of a theme token. They can come from
 * the address, so only a plain colour is let through: a hex code, or a colour function holding
 * nothing but numbers. A name, a variable, a `url()` or anything after the colour is refused, so a
 * link can never bring other CSS into the page.
 */

/** Longer than any colour written by hand or by a picker. */
const longest = 64;
const hex = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/;
const number = "[+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:%|deg|rad|turn)?";
const part = `(?:${number}|none)`;
const separator = "(?: ?, ?| ?/ ?| )";
const colourFunction = new RegExp(
  `^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\\( ?${part}(?:${separator}${part}){2,3} ?\\)$`,
);

/** A colour as the code writes it: lower case, spaces tidied. Undefined when it isn't one. */
export function parseColour(raw: string): string | undefined {
  if (raw.length > longest) return undefined;
  const colour = raw.trim().toLowerCase().replace(/ +/g, " ");
  if (!hex.test(colour) && !colourFunction.test(colour)) return undefined;
  // The browser has the last word on what is a colour; a server has no such check.
  if (typeof CSS !== "undefined" && CSS.supports && !CSS.supports("color", colour)) {
    return undefined;
  }
  return colour;
}

/** Any CSS colour as `#rrggbb`, read through a canvas; grey where the browser can't draw. */
export function toHex(colour: string): string {
  const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!context) return "#808080";
  context.canvas.width = 1;
  context.canvas.height = 1;
  context.fillStyle = colour;
  context.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data;
  return `#${[r, g, b].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}
