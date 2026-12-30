import { expect, type Page } from "@playwright/test";

/** The widths every page is checked at: a phone, a tablet, a small laptop and a desktop. */
export const sweepWidths = [390, 768, 1024, 1440] as const;

/**
 * Every docs route this build serves, read from its own `/llms.txt` (which lists exactly the
 * pages the build publishes), plus the component index.
 */
export async function docsRoutes(page: Page): Promise<string[]> {
  const response = await page.request.get("/llms.txt");
  expect(response.ok()).toBe(true);
  const text = await response.text();
  const routes = new Set<string>(["/docs/components"]);
  for (const match of text.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)) {
    const path = new URL(match[1] as string).pathname.replace(/\.md$/, "").replace(/\/$/, "");
    if (path === "/docs" || path.startsWith("/docs/")) routes.add(path);
  }
  return [...routes].sort();
}

/** Splits a list into `count` parts, so a long sweep runs as several tests in parallel. */
export function shard<T>(items: readonly T[], index: number, count: number): T[] {
  return items.filter((_, i) => i % count === index);
}

/** Opens a page and waits until it has its heading, its fonts and no running animation. */
export async function openSettled(page: Page, path: string): Promise<void> {
  const response = await page.goto(path);
  expect(response?.status(), `${path} answers`).toBeLessThan(400);
  await expect(page.locator("h1").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  // Entrances settle within a few seconds; a page that keeps replaying samples (the looks
  // showcase) never does, and is measured as it stands then.
  await page
    .waitForFunction(
      () =>
        document.getAnimations().every(
          (animation) =>
            animation.playState !== "running" ||
            // Endless animations (spinners, marquees, effects) never settle.
            animation.effect?.getTiming().iterations === Number.POSITIVE_INFINITY,
        ),
      undefined,
      { timeout: 5_000 },
    )
    .catch(() => undefined);
}

/**
 * The layout faults on the open page, as readable lines:
 *
 * - the page scrolls sideways;
 * - text or a control reaches past the viewport, or past a box that clips it, outside any region
 *   that scrolls sideways on purpose (a code block, a table);
 * - text cut short with an ellipsis or a line clamp;
 * - a block of the content column that sticks out of the column (`column` names the column).
 *
 * Hidden parts (aria-hidden, inert, visually hidden text) are left out: nobody reads them.
 */
export async function layoutFaults(page: Page, column?: string): Promise<string[]> {
  return page.evaluate((columnSelector) => {
    const faults: string[] = [];
    const root = document.documentElement;
    const width = root.clientWidth;

    const nameOf = (el: Element) => {
      const text = (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
      const slot = el.getAttribute("data-slot");
      const testId = el.getAttribute("data-testid");
      const label = el.getAttribute("aria-label");
      return `<${el.tagName.toLowerCase()}${slot ? ` data-slot=${slot}` : ""}${testId ? ` data-testid=${testId}` : ""}${label ? ` aria-label="${label}"` : ""}>${text ? ` "${text}"` : ""}`;
    };

    const hiddenFromEveryone = (el: Element) => {
      if (el.closest('[aria-hidden="true"], [inert], template, [hidden]')) return true;
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") return true;
      const rect = el.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return true;
      // Visually hidden text (sr-only) is clipped to a pixel on purpose.
      return style.position === "absolute" && style.clip !== "auto" && rect.width <= 2;
    };

    const scrollsSideways = (el: Element) => {
      const overflow = getComputedStyle(el).overflowX;
      return overflow === "auto" || overflow === "scroll";
    };

    if (root.scrollWidth > width + 1) {
      faults.push(`the page scrolls sideways: ${root.scrollWidth} px of content in ${width} px`);
    }

    // Text and controls: the elements people read or press.
    const readable = Array.from(
      document.querySelectorAll(
        "body a, body button, body input, body select, body textarea, body label, body h1, body h2, body h3, body h4, body p, body li, body td, body th, body dt, body dd, body code, body kbd, body figcaption, body [role=tab], body [role=button]",
      ),
    ).filter((el) => !hiddenFromEveryone(el));

    const reported = new Set<Element>();
    for (const el of readable) {
      // The cards of a moving row come in at one edge and leave at the other.
      if (el.closest("[data-slot=marquee-row]")) continue;
      const rect = el.getBoundingClientRect();
      // Past the viewport, unless a region that scrolls sideways holds it.
      let holder: Element | null = el.parentElement;
      let clipper: Element | null = null;
      while (holder && holder !== document.body) {
        if (scrollsSideways(holder)) break;
        const overflow = getComputedStyle(holder).overflowX;
        if (!clipper && (overflow === "hidden" || overflow === "clip")) clipper = holder;
        holder = holder.parentElement;
      }
      const inScroller = holder !== null && holder !== document.body;
      if (inScroller) continue;
      if (rect.right > width + 1 || rect.left < -1) {
        faults.push(
          `${nameOf(el)} reaches past the viewport (${Math.round(rect.left)}–${Math.round(rect.right)} of ${width} px)`,
        );
        reported.add(el);
        continue;
      }
      if (clipper) {
        const box = clipper.getBoundingClientRect();
        if (rect.right > box.right + 1 || rect.left < box.left - 1) {
          faults.push(`${nameOf(el)} is cut off by ${nameOf(clipper)}`);
          reported.add(el);
        }
      }
    }

    // Text cut short with an ellipsis or a line clamp.
    for (const el of Array.from(document.querySelectorAll("body *"))) {
      if (reported.has(el) || hiddenFromEveryone(el)) continue;
      const style = getComputedStyle(el);
      const ellipsis = style.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1;
      const clamped =
        style.webkitLineClamp !== "none" &&
        style.webkitLineClamp !== "" &&
        el.scrollHeight > el.clientHeight + 1;
      if (ellipsis || clamped) faults.push(`${nameOf(el)} is cut short`);
    }

    // Blocks of the content column stay inside it.
    const columnElement = columnSelector ? document.querySelector(columnSelector) : null;
    if (columnElement) {
      const box = columnElement.getBoundingClientRect();
      const style = getComputedStyle(columnElement);
      const left = box.left + Number.parseFloat(style.paddingLeft);
      const right = box.right - Number.parseFloat(style.paddingRight);
      const blocks = Array.from(columnElement.querySelectorAll(":scope > *, :scope > article > *"));
      for (const block of blocks) {
        if (hiddenFromEveryone(block) || block.tagName === "ARTICLE") continue;
        const rect = block.getBoundingClientRect();
        if (rect.left < left - 1 || rect.right > right + 1) {
          faults.push(
            `${nameOf(block)} sticks out of the content column (${Math.round(rect.left)}–${Math.round(rect.right)}, column ${Math.round(left)}–${Math.round(right)})`,
          );
        }
      }
    }
    return faults;
  }, column);
}
