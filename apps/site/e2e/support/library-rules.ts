import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { type CDPSession, expect, type Frame, type Page } from "@playwright/test";
import { libraryItemUrl } from "../../src/lib/motion-library";

/**
 * Runs a rule over many motion-library items at once: their previews open in frames side by side
 * on one page, so a rule that has to watch for five seconds watches them all in the same five.
 */

const ui = fileURLToPath(new URL("../../../../packages/ui/", import.meta.url));

export interface LibraryItem {
  name: string;
  family: string;
  tags: readonly string[];
  /** The page that shows it on its own. */
  preview: string;
  /** Its expanded playground, which takes its props as query values. */
  playground: string;
  /** Its presets' names. */
  presets: readonly string[];
  /** A component effect: it plays on a press, not on its own. */
  effect: boolean;
  /** For a component effect, what it adds or marks on the components around it. */
  own?: string;
}

/** Every item with a family, and every component effect, from the registry's source. */
export async function libraryItems(): Promise<LibraryItem[]> {
  const items: LibraryItem[] = [];
  for (const folder of ["src", "effects"]) {
    for (const name of (await readdir(path.join(ui, folder))).sort()) {
      const file = path.join(ui, folder, name, "item.json");
      const item = JSON.parse(await readFile(file, "utf8").catch(() => "{}")) as {
        kind?: string;
        meta?: { family?: string; tags?: string[] };
      };
      const effect = item.kind === "effect";
      const family = effect ? "component-effects" : item.meta?.family;
      if (!family) continue;
      const playground = `${libraryItemUrl(name, family)}/playground`;
      const preview = effect ? playground : `/preview/${name}`;
      const source = await readFile(path.join(ui, folder, name, "presets.ts"), "utf8").catch(
        () => "",
      );
      const presets = [...source.matchAll(/^ {2}"?([a-z0-9-]+)"?: \{/gm)].map((m) => m[1] ?? "");
      const tags = item.meta?.tags ?? [];
      const own = effect ? { own: `[data-slot^="${name}"], [data-${name}]` } : {};
      items.push({ name, family, effect, preview, playground, tags, presets, ...own });
    }
  }
  return items;
}

/** Splits a list into groups of at most `size`. */
export function groupsOf<T>(list: readonly T[], size: number): T[][] {
  const groups: T[][] = [];
  for (let at = 0; at < list.length; at += size) groups.push(list.slice(at, at + size));
  return groups;
}

export const frameSize = { width: 600, height: 420 };
const perRow = 3;
export const libraryViewport = { width: frameSize.width * perRow, height: frameSize.height * 2 };
/** As many frames as the page shows at once. */
export const perPage = perRow * 2;

/** What the script below leaves on each frame's window. */
interface Watched {
  /** How many animation frames the page has asked for. */
  asked: number;
  /** The browser's own requestAnimationFrame, which isn't counted. */
  frame: typeof requestAnimationFrame;
  contexts: WebGL2RenderingContext[];
}
declare global {
  interface Window {
    libraryWatch: Watched;
  }
}

/** Counts animation frames and keeps each WebGL context, from before the page's own scripts. */
function watch(withoutWebGL: boolean) {
  const frame = window.requestAnimationFrame.bind(window);
  const watched: Watched = { asked: 0, frame, contexts: [] };
  window.libraryWatch = watched;
  window.requestAnimationFrame = (callback) => {
    watched.asked++;
    return frame(callback);
  };
  const open = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args) {
    if (withoutWebGL && String(args[0]).startsWith("webgl")) return null;
    const context = Reflect.apply(open, this, args);
    if (context instanceof WebGL2RenderingContext) watched.contexts.push(context);
    return context;
  } as typeof open;
}

export interface Opened {
  /** Each item's frame, in the order given. */
  frames: { name: string; frame: Frame }[];
  /** Every error the page or a frame logged. */
  errors: string[];
}

/** Opens some addresses side by side and waits until each has started. */
export async function openTogether(
  page: Page,
  addresses: readonly { name: string; url: string }[],
  { withoutWebGL = false }: { withoutWebGL?: boolean } = {},
): Promise<Opened> {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(watch, withoutWebGL);
  const { width, height } = frameSize;
  const list = addresses
    .map(
      ({ url }, index) =>
        `<iframe id="item-${index}" title="${index}" src="${url}" width="${width}" height="${height}"></iframe>`,
    )
    .join("");
  // A page of its own, so nothing but the items moves on it. The space below is for scrolling.
  await page.route("**/library-rules", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<!doctype html><title>Library rules</title><link rel="icon" href="data:,"><style>body{margin:0}iframe{border:0;display:block;float:left}div{clear:both;height:4000px}</style>${list}<div></div>`,
    }),
  );
  await page.goto("/library-rules");
  const frames: Opened["frames"] = [];
  for (const [index, { name }] of addresses.entries()) {
    const frame = await (await page.locator(`#item-${index}`).elementHandle())?.contentFrame();
    if (!frame) throw new Error(`${name} has no frame`);
    await expect(frame.locator("[data-ready]").first(), name).toBeVisible({ timeout: 60_000 });
    frames.push({ name, frame });
  }
  return { frames, errors };
}

/**
 * The animations still running in a frame, and how many animation frames it asks for, over
 * `ms`. `beats` counts the browser's own frames in that time: without any, the frame was asleep
 * and the count says nothing. `own` narrows the animations to a component effect's elements.
 */
export const activity = (
  frame: Frame,
  ms: number,
  { allowEssential = false, own }: { allowEssential?: boolean; own?: string | undefined } = {},
) =>
  frame.evaluate(
    async ({ ms: length, allowEssential: allow, own: mine }) => {
      const { libraryWatch: watched } = window;
      const before = watched.asked;
      const running = new Set<string>();
      let beats = 0;
      const start = performance.now();
      while (performance.now() - start < length) {
        await new Promise((done) => watched.frame(done));
        beats++;
        for (const animation of document.getAnimations()) {
          const effect = animation.effect as KeyframeEffect | null;
          if (animation.playState !== "running" || !effect?.target) continue;
          // One that follows the scroll position moves only when the reader does.
          if (!(animation.timeline instanceof DocumentTimeline)) continue;
          if (mine && !effect.target.closest(mine)) continue;
          if (allow && effect.target.closest("[data-motion-essential]")) continue;
          // A change of opacity or colour alone is how reduced motion lets a state show.
          if (allow && animation instanceof CSSTransition) {
            if (/opacity|color|shadow/.test(animation.transitionProperty)) continue;
          }
          const slot = effect.target.closest("[data-slot]")?.getAttribute("data-slot") ?? "page";
          running.add(`${effect.target.tagName.toLowerCase()} in ${slot}`);
        }
      }
      return { asked: watched.asked - before, beats, running: [...running] };
    },
    { ms, allowEssential, own },
  );

/** Tells every frame that its tab went to the background or came back. */
export async function setHidden(opened: Opened, hidden: boolean) {
  await Promise.all(
    opened.frames.map(({ frame }) =>
      frame.evaluate((value) => {
        const state = value ? "hidden" : "visible";
        Object.defineProperty(document, "visibilityState", {
          configurable: true,
          get: () => state,
        });
        Object.defineProperty(document, "hidden", { configurable: true, get: () => value });
        document.dispatchEvent(new Event("visibilitychange"));
      }, hidden),
    ),
  );
}

/** The fewest changes of brightness in a second that break the rule, and the least that counts. */
const tooMany = 4;
const leastChange = 0.1;
/**
 * How many patches of any three by three have to change like that to count as light that flashes.
 * WCAG lets less than a quarter of any 341 by 256 px flash, which is just over two patches: a
 * letter that bounces through one is movement, not a flash.
 */
const leastPatches = 3;

/**
 * Counts changes of brightness: each time a value turns and then moves by a tenth of the whole
 * range or more. Returns the most in any one second.
 */
function mostChanges(samples: readonly { at: number; value: number }[], least: number): number {
  const turns: number[] = [];
  let heading = 0;
  // The furthest it has gone in the way it is heading: both ways until it first moves.
  let [low, high] = [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
  for (const { at, value } of samples) {
    low = Math.min(low, value);
    high = Math.max(high, value);
    const turned =
      heading !== 1 && value - low >= least ? 1 : heading !== -1 && high - value >= least ? -1 : 0;
    if (turned === 0) continue;
    heading = turned;
    turns.push(at);
    [low, high] = [value, value];
  }
  return Math.max(0, ...turns.map((at) => turns.filter((t) => t >= at && t < at + 1000).length));
}

/**
 * Watches every frame for `ms` and returns what changes brightness more than three times in a
 * second: an element, by its opacity, or a part of the picture, by the average light of patches
 * 100 px wide. Words that travel through a patch, or fill only one, aren't light that flashes.
 */
export async function flashes(page: Page, opened: Opened, ms: number): Promise<string[]> {
  const session: CDPSession = await page.context().newCDPSession(page);
  const pictures: { at: number; data: string }[] = [];
  session.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    pictures.push({ at: (metadata.timestamp ?? 0) * 1000, data });
    void session.send("Page.screencastFrameAck", { sessionId }).catch(() => undefined);
  });
  await session.send("Page.startScreencast", {
    format: "jpeg",
    quality: 60,
    maxWidth: libraryViewport.width / 4,
    maxHeight: libraryViewport.height / 4,
  });
  const perElement = await Promise.all(
    opened.frames.map(({ frame }) =>
      frame.evaluate(async (length) => {
        const { libraryWatch: watched } = window;
        const seen = new Map<Element, { at: number; value: number }[]>();
        const start = performance.now();
        while (performance.now() - start < length) {
          await new Promise((done) => watched.frame(done));
          const at = performance.now();
          const targets = document
            .getAnimations()
            .map((animation) => (animation.effect as KeyframeEffect | null)?.target)
            .filter((target): target is Element => target != null);
          for (const target of new Set(targets)) {
            const samples = seen.get(target) ?? [];
            samples.push({ at, value: Number(getComputedStyle(target).opacity) });
            seen.set(target, samples);
          }
        }
        return [...seen.values()].filter((list) =>
          list.some((one) => one.value !== list[0]?.value),
        );
      }, ms),
    ),
  );
  await session.send("Page.stopScreencast");
  await session.detach();
  const found: string[] = [];
  for (const [index, elements] of perElement.entries()) {
    const most = Math.max(0, ...elements.map((samples) => mostChanges(samples, leastChange)));
    if (most >= tooMany)
      found.push(
        `${opened.frames[index]?.name}: an element changes brightness ${most}× in a second`,
      );
  }
  // The average light of each patch in each picture, read back in the page itself.
  const light = await page.evaluate(
    async ({ list, columns, rows }) => {
      const canvas = new OffscreenCanvas(columns, rows);
      const pen = canvas.getContext("2d", { willReadFrequently: true });
      if (!pen) return [];
      pen.imageSmoothingQuality = "high";
      const channel = (value: number) =>
        value <= 10 ? value / 3294 : ((value / 255 + 0.055) / 1.055) ** 2.4;
      const all: number[][] = [];
      for (const { data } of list) {
        const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
        const image = await createImageBitmap(new Blob([bytes], { type: "image/jpeg" }));
        pen.drawImage(image, 0, 0, columns, rows);
        const { data: px } = pen.getImageData(0, 0, columns, rows);
        const row: number[] = [];
        for (let i = 0; i < px.length; i += 4)
          row.push(
            0.2126 * channel(px[i] ?? 0) +
              0.7152 * channel(px[i + 1] ?? 0) +
              0.0722 * channel(px[i + 2] ?? 0),
          );
        all.push(row);
      }
      return all;
    },
    {
      list: pictures,
      columns: libraryViewport.width / 100,
      rows: Math.round(libraryViewport.height / 105),
    },
  );
  const [columns, rows] = [libraryViewport.width / 100, libraryViewport.height / 105];
  for (const [index, { name }] of opened.frames.entries()) {
    const [left, top] = [(index % perRow) * 6, Math.floor(index / perRow) * 4];
    const busy: { x: number; y: number; changes: number }[] = [];
    for (let y = top; y < Math.min(rows, top + 4); y++) {
      for (let x = left; x < Math.min(columns, left + 6); x++) {
        const samples = light.map((row, at) => ({
          at: pictures[at]?.at ?? 0,
          value: row[y * columns + x] ?? 0,
        }));
        const changes = mostChanges(samples, leastChange);
        if (changes >= tooMany) busy.push({ x, y, changes });
      }
    }
    // The three by three patches that start at each place around a busy one.
    const together = busy.flatMap((one) =>
      [-2, -1, 0].flatMap((dy) =>
        [-2, -1, 0].map((dx) =>
          busy.filter(
            ({ x, y }) =>
              x >= one.x + dx && x < one.x + dx + 3 && y >= one.y + dy && y < one.y + dy + 3,
          ),
        ),
      ),
    );
    const flashing = together.filter((patches) => patches.length >= leastPatches).flat();
    const most = Math.max(0, ...flashing.map(({ changes }) => changes));
    if (most >= tooMany)
      found.push(`${name}: part of the picture changes brightness ${most}× in a second`);
  }
  // Twenty pictures a second are enough to see four changes in one; fewer would prove nothing.
  if (pictures.length < (ms / 1000) * 10 && perElement.some((list) => list.length > 0))
    found.push(`only ${pictures.length} pictures in ${ms} ms`);
  return found;
}

/**
 * How much an item draws in one frame: the visible pieces in its hidden layer, and the marks a
 * canvas paints, once every piece has arrived. For comparing an item with itself, on another kind
 * of pointer.
 */
export const drawn = (frame: Frame, name: string) =>
  frame.evaluate(async (slot) => {
    const root = document.querySelector(`[data-slot="${slot}"], [data-card="${slot}"]`);
    if (!root) return -1;
    let marks = 0;
    const count = <T extends object>(proto: T, method: keyof T & string, size: number | null) => {
      const own = proto[method] as (...args: number[]) => unknown;
      Object.assign(proto, {
        [method](this: unknown, ...args: number[]) {
          marks += size === null ? 1 : (args[size] ?? 0);
          return Reflect.apply(own, this, args);
        },
      });
      return () => Object.assign(proto, { [method]: own });
    };
    const flat = CanvasRenderingContext2D.prototype;
    const gl = WebGL2RenderingContext.prototype;
    const undo = [
      count(flat, "arc", null),
      count(flat, "rect", null),
      count(flat, "fillRect", null),
      count(flat, "drawImage", null),
      count(gl, "drawArrays", 2),
      count(gl, "drawArraysInstanced", 3),
    ];
    // Pieces may come in one after another, so it counts until three looks in a row agree.
    const looks: number[] = [];
    const steady = () => {
      const last = looks.slice(-3);
      return last.length === 3 && Math.min(...last) > Math.max(...last) * 0.95;
    };
    while (!steady() && looks.length < 60) {
      marks = 0;
      for (let i = 0; i < 10; i++) await new Promise((done) => window.libraryWatch.frame(done));
      looks.push(marks / 10);
    }
    for (const put of undo) put();
    const pieces = [...root.querySelectorAll("[aria-hidden] *")].filter(
      (element) => element.checkVisibility({ visibilityProperty: true }) && !element.closest("svg"),
    ).length;
    return pieces + (looks.at(-1) ?? 0);
  }, name);
