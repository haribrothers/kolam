import type { Page } from "@playwright/test";
import { highlightedItems } from "./component-system";

/** Opens a page with transitions off, so styles read at their end value. */
export async function openQuiet(page: Page, url: string): Promise<void> {
  await page.goto(url);
  await page.locator("main").first().waitFor();
  await page.addStyleTag({
    content:
      "*, *::before, *::after { transition: none !important; animation-duration: 0s !important; }",
  });
}

/** Opens a component's states demo with transitions off. */
export async function openStates(page: Page, item: string): Promise<void> {
  await openQuiet(page, `/preview/${item}?view=states`);
  await page.locator("main[data-ready]").waitFor();
}

export interface FocusResult {
  target: string;
  expected: "ring" | "field";
  shown: string;
}

/**
 * Focuses every focusable element on the page from the keyboard and reports the ones that don't
 * show the focus style their kind needs: form fields (text entry, selects and the triggers drawn as
 * fields) the accent border with the halo, everything else the 2 px ring with a 2 px gap. The style may sit on the element, a pseudo-element or one of
 * the few wrappers around it that draw the control.
 */
export async function checkFocus(
  page: Page,
  exceptions: string[],
  fieldTriggers: string[],
): Promise<FocusResult[]> {
  await page.keyboard.press("Shift");
  return page.evaluate(
    ({ exceptions, fieldTriggers, highlightedItems }) => {
      const formField = (el: Element) =>
        el.matches(
          "textarea, select, [contenteditable=true], [role=spinbutton], [role=combobox], input:not([type=checkbox], [type=radio], [type=range], [type=button], [type=submit], [type=reset], [type=file], [type=color])",
        ) || fieldTriggers.some((selector) => el.matches(selector));
      const ringOf = /0px 0px 0px 2px.*0px 0px 0px [45]px/;
      const ringColour = (el: Element) => {
        const probe = document.createElement("span");
        probe.style.color = "var(--ring)";
        (el.closest("[data-mode]") ?? document.body).appendChild(probe);
        const colour = getComputedStyle(probe).color;
        probe.remove();
        return colour;
      };
      const shownOn = (el: Element): string => {
        // A card that turns in 3D draws its ring on a layer of its own, over both of its sides.
        const layers = [...el.querySelectorAll(":scope > [aria-hidden=true]")];
        if (layers.some((layer) => ringOf.test(getComputedStyle(layer).boxShadow))) return "ring";
        // A carousel's stage and a bar's button draw it on the card in front and on the icon's tile.
        const parts = [...el.querySelectorAll("[data-front], [data-face]")];
        if (parts.some((part) => ringOf.test(getComputedStyle(part).boxShadow))) return "ring";
        let node: Element | null = el;
        for (let depth = 0; node && depth < 5 && node.tagName !== "MAIN"; depth++) {
          for (const pseudo of [null, "::before", "::after"]) {
            const style = getComputedStyle(node, pseudo);
            const shadow = style.boxShadow;
            if (ringOf.test(shadow) && !/inset/.test(shadow)) {
              return "ring";
            }
            if (/inset/.test(shadow) && /0px 0px 0px 3px/.test(shadow)) {
              const bordered = Number.parseFloat(style.borderTopWidth) > 0;
              if (!bordered || style.borderTopColor === ringColour(node)) return "field";
              return "halo without the accent border";
            }
          }
          node = node.parentElement;
        }
        return "nothing";
      };

      const results: { target: string; expected: "ring" | "field"; shown: string }[] = [];
      const focusable = [
        ...document.querySelectorAll(
          "main a[href], main button, main input, main select, main textarea, main summary, main [tabindex], main [contenteditable=true]",
        ),
      ].filter((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.width <= 1 || rect.height <= 1 || el.closest("[aria-hidden=true]")) return false;
        if ((el as HTMLElement).tabIndex < 0 || el.matches(":disabled")) return false;
        if (el.matches(highlightedItems)) return false;
        return !exceptions.some((selector) => el.closest(selector));
      });
      for (const el of focusable) {
        (el as HTMLElement).focus();
        if (document.activeElement !== el) continue;
        const expected = formField(el) ? "field" : "ring";
        const shown = shownOn(el);
        if (shown !== expected) {
          const name = (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 30);
          const role = el.getAttribute("role") ?? el.tagName.toLowerCase();
          const slot = el.closest("[data-slot]")?.getAttribute("data-slot") ?? "no slot";
          results.push({ target: `${role} in ${slot} "${name}"`, expected, shown });
        }
        (el as HTMLElement).blur();
      }
      return results;
    },
    { exceptions, fieldTriggers, highlightedItems },
  );
}

/** Interactive elements that are disabled, each marked with data-system-disabled="<index>". */
export async function markDisabled(page: Page, exceptions: string[]): Promise<number> {
  return page.evaluate((exceptions) => {
    const interactive =
      "button, input, select, textarea, a, [role=button], [role=tab], [role=checkbox], [role=radio], [role=switch], [role=option], [role=menuitem], [role=menuitemcheckbox], [role=menuitemradio], [role=slider], [role=combobox], [role=link], [role=treeitem], [role=spinbutton]";
    let index = 0;
    for (const el of document.querySelectorAll(
      "main :disabled, main [aria-disabled=true], main [data-disabled]",
    )) {
      if (!el.matches(interactive)) continue;
      if (exceptions.some((selector) => el.closest(selector))) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) continue;
      if (getComputedStyle(el).visibility === "hidden") continue;
      el.setAttribute("data-system-disabled", String(index++));
    }
    return index;
  }, exceptions);
}

export interface DisabledLook {
  target: string;
  opacity: number;
  /** The text is dimmed to the faint token. */
  faint: boolean;
  announced: boolean;
  named: boolean;
  look: string;
}

/** What a marked disabled element looks like and tells assistive technology. */
export function disabledLook(page: Page, index: number): Promise<DisabledLook> {
  return page.locator(`[data-system-disabled="${index}"]`).evaluate((el) => {
    let opacity = 1;
    for (
      let node: Element | null = el;
      node && node.tagName !== "MAIN";
      node = node.parentElement
    ) {
      opacity *= Number.parseFloat(getComputedStyle(node).opacity);
    }
    const announced =
      el.matches(":disabled") || el.closest("[aria-disabled=true], fieldset:disabled") !== null;
    const labelledBy = (el.getAttribute("aria-labelledby") ?? "")
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent ?? "")
      .join("");
    const labels = [...((el as HTMLInputElement).labels ?? [])].map((l) => l.textContent).join("");
    const text = [
      el.getAttribute("aria-label"),
      labelledBy,
      labels,
      el.textContent,
      (el as HTMLInputElement).value,
      el.getAttribute("placeholder"),
      el.getAttribute("title"),
      el.closest("label")?.textContent,
    ]
      .filter(Boolean)
      .join("")
      .trim();
    const style = getComputedStyle(el);
    const probe = document.createElement("span");
    probe.style.color = "var(--faint-foreground)";
    (el.closest("[data-mode]") ?? document.body).appendChild(probe);
    const faint = getComputedStyle(probe).color === style.color;
    probe.remove();
    const look = [
      style.backgroundColor,
      style.color,
      style.borderTopColor,
      style.boxShadow,
      style.textDecorationLine,
    ].join(" | ");
    const role = el.getAttribute("role") ?? el.tagName.toLowerCase();
    const slot = el.closest("[data-slot]")?.getAttribute("data-slot") ?? "no slot";
    return {
      target: `${role} in ${slot} "${text.slice(0, 30)}"`,
      opacity: Math.round(opacity * 100) / 100,
      faint,
      announced,
      named: text.length > 0,
      look,
    };
  });
}

/** The largest corner radius of every element matching `selector`, with its size. */
export function cornersOf(
  page: Page,
  selector: string,
): Promise<{ radius: number; width: number; height: number }[]> {
  return page.evaluate((selector) => {
    return [...document.querySelectorAll(selector)]
      .filter((el) => el.closest("main") && el.getBoundingClientRect().width > 0)
      .map((el) => {
        const style = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        const radius = Math.max(
          ...[
            style.borderTopLeftRadius,
            style.borderTopRightRadius,
            style.borderBottomLeftRadius,
            style.borderBottomRightRadius,
          ].map((r) => {
            if (r.endsWith("%")) return (Number.parseFloat(r) / 100) * rect.height * 2;
            return Number.parseFloat(r);
          }),
        );
        return { radius, width: rect.width, height: rect.height };
      });
  }, selector);
}
