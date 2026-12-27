import type { Page } from "@playwright/test";

/** The smallest touch target on phone layouts and under a coarse pointer. */
export const minTouchTarget = 44;

export interface SmallTarget {
  target: string;
  width: number;
  height: number;
}

/**
 * Targets allowed below 44 × 44 px, each with the exception that permits it (target size
 * exceptions: inline, equivalent, user agent control, essential). Keyed by component; `selector`
 * matches the element inside that component's demo.
 */
export const touchTargetExceptions: Record<string, { selector: string; reason: string }[]> = {
  "marquee-wall": [
    {
      selector: "[data-tile]",
      reason:
        "Every tile is at least 120 px wide, but the wall moves them out past its edges, where only a part still shows.",
    },
  ],
};

/**
 * Measures the touch target of every enabled interactive element on the page by hit testing:
 * from the element's centre it walks out horizontally and vertically while the point still lands
 * on the element, one of its labels or something inside them. So a small checkbox inside a 44 px
 * label row, or a button whose hit area is widened by a pseudo-element, measures its real target.
 * A text field (or a segment of one) measures the box drawn around it, and a tap on the border
 * line of that box counts for the part inside. Links inside running text are exempt (the inline
 * exception), as are the listed exceptions.
 */
export async function measureTouchTargets(page: Page, item: string): Promise<SmallTarget[]> {
  const exempt = (touchTargetExceptions[item] ?? []).map((e) => e.selector);
  return page.evaluate(
    ({ min, exempt }) => {
      const interactive = [
        "a[href]",
        "button",
        "input:not([type=hidden])",
        "select",
        "textarea",
        "summary",
        "[contenteditable=true]",
        "[role=separator][tabindex]",
        ...[
          "button",
          "link",
          "checkbox",
          "radio",
          "switch",
          "tab",
          "menuitem",
          "menuitemcheckbox",
          "menuitemradio",
          "option",
          "slider",
          "combobox",
          "spinbutton",
          "treeitem",
          "gridcell",
        ].map((role) => `[role=${role}]`),
      ].join(",");

      const label = (el: Element) => {
        const role = el.getAttribute("role");
        const name =
          el.getAttribute("aria-label") ??
          el.textContent?.trim().replace(/\s+/g, " ").slice(0, 40) ??
          "";
        return `${el.tagName.toLowerCase()}${role ? `[role=${role}]` : ""} "${name}"`;
      };

      const isDisabled = (el: Element) =>
        el.matches(":disabled") ||
        el.closest("[aria-disabled=true], [data-disabled], fieldset:disabled, [inert]") !== null;

      // A link in running text: the block around it holds more text than the link itself.
      const isInlineLink = (el: Element) => {
        if (el.tagName !== "A" || !getComputedStyle(el).display.startsWith("inline")) return false;
        const block = el.parentElement;
        const own = el.textContent?.trim().length ?? 0;
        return block !== null && (block.textContent?.trim().length ?? 0) > own + 1;
      };

      const isRendered = (el: Element) => {
        const rect = el.getBoundingClientRect();
        if (rect.width <= 1 || rect.height <= 1) return false;
        const style = getComputedStyle(el);
        if (style.visibility === "hidden" || style.display === "none") return false;
        return !el.closest("[hidden], [aria-hidden=true]");
      };

      const textEntry = (el: Element) =>
        el.matches(
          "textarea, [contenteditable=true], [role=spinbutton], input:not([type=checkbox], [type=radio], [type=range], [type=button], [type=submit], [type=reset], [type=file], [type=color])",
        );
      // The nearest of the element and its close wrappers that draws a border.
      const fieldBox = (el: Element) => {
        let node: Element | null = el;
        for (let depth = 0; node && depth < 4; depth++, node = node.parentElement) {
          if (Number.parseFloat(getComputedStyle(node).borderTopWidth) > 0) return node;
        }
        return el;
      };

      // A tap on the border line of the field drawn around a part belongs to that part.
      const onBorderAround = (at: Element, el: Element, x: number, y: number) => {
        if (!at.contains(el)) return false;
        const style = getComputedStyle(at);
        const rect = at.getBoundingClientRect();
        return (
          x < rect.left + Number.parseFloat(style.borderLeftWidth) ||
          x >= rect.right - Number.parseFloat(style.borderRightWidth) ||
          y < rect.top + Number.parseFloat(style.borderTopWidth) ||
          y >= rect.bottom - Number.parseFloat(style.borderBottomWidth)
        );
      };

      const small: { target: string; width: number; height: number }[] = [];
      for (const el of document.querySelectorAll(interactive)) {
        if (!isRendered(el) || isDisabled(el) || isInlineLink(el)) continue;
        if (exempt.some((selector) => el.matches(selector))) continue;
        // An element inside another target (an icon in a button) is measured with its parent.
        const outer = el.parentElement?.closest(interactive);
        if (outer && outer !== el && isRendered(outer) && !outer.matches("[role=group]")) {
          const tag = el.tagName;
          if (tag !== "INPUT" && tag !== "BUTTON" && tag !== "A" && tag !== "SELECT") continue;
        }

        el.scrollIntoView({ block: "center", inline: "center" });
        const labels = [
          ...((el as HTMLInputElement).labels ?? []),
          ...(el.closest("label") ? [el.closest("label") as Element] : []),
        ];
        // A text field's target is the box drawn around it, which may be a wrapper with addons.
        const box = textEntry(el) ? fieldBox(el) : el;
        const hits = (x: number, y: number) => {
          const at = document.elementFromPoint(x, y);
          if (!at) return false;
          if (box.contains(at) || labels.some((label) => label.contains(at))) return true;
          return onBorderAround(at, el, x, y);
        };
        const rect = el.getBoundingClientRect();
        let cx = rect.left + rect.width / 2;
        let cy = rect.top + rect.height / 2;
        if (!hits(cx, cy)) {
          // Something covers the centre; find any point of the element that still takes a tap.
          let found = false;
          for (let y = rect.top + 1; y < rect.bottom && !found; y += 2) {
            for (let x = rect.left + 1; x < rect.right && !found; x += 2) {
              if (hits(x, y)) {
                cx = x;
                cy = y;
                found = true;
              }
            }
          }
          if (!found) continue;
        }
        const reach = (dx: number, dy: number) => {
          let distance = 0;
          while (distance < 200 && hits(cx + dx * (distance + 1), cy + dy * (distance + 1))) {
            distance += 1;
          }
          return distance;
        };
        const width = reach(-1, 0) + reach(1, 0) + 1;
        const height = reach(0, -1) + reach(0, 1) + 1;
        if (width < min - 1 || height < min - 1) {
          small.push({ target: label(el), width, height });
        }
      }
      return small;
    },
    { min: minTouchTarget, exempt },
  );
}
