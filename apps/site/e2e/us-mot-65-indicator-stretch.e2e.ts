import { expect, type Page, test } from "@playwright/test";

// The Tabs and SegmentedControl indicator stretches toward the new choice: its leading edge sets
// off first and lands first, the trailing edge follows, and both land together at the end of
// --indicator-duration with a 1 px squash. The productive scheme and the Enterprise-sharp look set
// the stretch to 0, so both edges move as one; with reduced motion it jumps.

interface Frame {
  t: number;
  start: number;
  end: number;
}

async function preview(page: Page, item: string, primitives: string, look = "flat") {
  await page.goto(`/preview/${item}?primitives=${primitives}&look=${look}`);
  await expect(page.locator("main[data-ready]")).toBeVisible();
  // A slow move gives many frames to read.
  await page.addStyleTag({ content: ":root { --indicator-duration: 600ms; }" });
}

/**
 * Clicks a choice and records the indicator's left and right edges, in page px, each frame until
 * it has been still for a while. `read` finds the indicator box in the page.
 */
async function record(page: Page, click: string, kind: "tabs" | "segmented"): Promise<Frame[]> {
  return page.evaluate(
    async ({ click, kind }) => {
      const frame = () => new Promise((done) => requestAnimationFrame(done));
      const box = () => {
        if (kind === "segmented") {
          const group = document.querySelector('[role=radiogroup][aria-label="Calendar range"]');
          const indicator = group?.querySelector("[data-slot=segmented-control-indicator]");
          const rect = indicator?.getBoundingClientRect();
          return rect ? { start: rect.left, end: rect.right } : null;
        }
        const list = document.querySelector('[role=tablist][aria-label="Project"]');
        const tab = list?.querySelector<HTMLElement>("[role=tab][aria-selected=true]");
        if (!tab) return null;
        const rect = tab.getBoundingClientRect();
        const style = getComputedStyle(tab, "::after");
        return {
          start: rect.left + Number.parseFloat(style.left),
          end: rect.right - Number.parseFloat(style.right),
        };
      };
      const target =
        kind === "segmented"
          ? [
              ...document.querySelectorAll<HTMLElement>(
                '[role=radiogroup][aria-label="Calendar range"] [role=radio]',
              ),
            ].find((radio) => radio.textContent?.trim() === click)
          : [
              ...document.querySelectorAll<HTMLElement>(
                '[role=tablist][aria-label="Project"] [role=tab]',
              ),
            ].find((tab) => tab.textContent?.trim() === click);
      // Radix tabs choose on mouse down, Base UI tabs and both segmented controls on click.
      target?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 }));
      target?.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }));
      target?.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, button: 0 }));
      target?.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, button: 0 }));
      target?.click();
      const begun = performance.now();
      const frames: { t: number; start: number; end: number }[] = [];
      while (performance.now() - begun < 1100) {
        await frame();
        const now = box();
        if (now) frames.push({ t: performance.now() - begun, ...now });
      }
      return frames;
    },
    { click, kind },
  );
}

/** How far along each edge is, from 0 at the first frame to 1 at the last. */
function progress(frames: Frame[]) {
  const first = frames[0] as Frame;
  const last = frames.at(-1) as Frame;
  const along = (edge: "start" | "end", f: Frame) =>
    (f[edge] - first[edge]) / (last[edge] - first[edge] || 1);
  return frames.map((f) => ({
    t: f.t,
    start: along("start", f),
    end: along("end", f),
    width: f.end - f.start,
  }));
}

const cases = [
  { item: "tabs", kind: "tabs", from: "Overview", to: "Settings" },
  { item: "segmented-control", kind: "segmented", from: "Day", to: "Month" },
] as const;

for (const { item, kind, to } of cases) {
  for (const primitives of ["base-ui", "radix"]) {
    test.describe(`US-MOT-65 ${item} indicator stretch (${primitives})`, () => {
      test("the leading edge sets off and lands first, the indicator stretches, and both edges land together at the end of --indicator-duration", async ({
        page,
      }) => {
        await preview(page, item, primitives);
        const frames = await record(page, to, kind);
        const steps = progress(frames);
        const first = frames[0] as Frame;
        const last = frames.at(-1) as Frame;
        // A forward move: the end edge leads.
        expect(last.end).toBeGreaterThan(first.end + 20);
        const leadLands = steps.find((s) => s.end > 0.99)?.t ?? Number.POSITIVE_INFINITY;
        const trailLands = steps.find((s) => s.start > 0.99)?.t ?? Number.POSITIVE_INFINITY;
        expect(leadLands).toBeLessThan(trailLands);
        // Mid-move the end edge is further along than the start edge, so the indicator is wider
        // than at either end.
        const widest = Math.max(...steps.map((s) => s.width));
        const rest = Math.max(first.end - first.start, last.end - last.start);
        expect(widest).toBeGreaterThan(rest + 8);
        // Both edges are home by the end of the move, with room for a frame or two.
        expect(trailLands).toBeLessThan(600 + 80);
        expect(trailLands).toBeGreaterThan(400);
      });

      test("the Enterprise-sharp look sets the stretch to 0, so both edges move as one", async ({
        page,
      }) => {
        await preview(page, item, primitives, "enterprise");
        const frames = await record(page, to, kind);
        const steps = progress(frames);
        for (const step of steps) expect(Math.abs(step.end - step.start)).toBeLessThan(0.06);
      });

      test("with reduced motion it jumps", async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await preview(page, item, primitives);
        const frames = await record(page, to, kind);
        const last = frames.at(-1) as Frame;
        // From the second frame on it already sits under the new choice.
        for (const f of frames.slice(1)) {
          expect(f.start).toBeCloseTo(last.start, 0);
          expect(f.end).toBeCloseTo(last.end, 0);
        }
      });
    });
  }
}
