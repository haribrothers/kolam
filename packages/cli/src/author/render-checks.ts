/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
import { readdir, readFile, realpath } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  type CheckResult,
  fetchItem,
  planItemFiles,
  resolveRegistry,
  sourceKey,
} from "@kolamui/registry";
import { kolamJson, type RegistryItem } from "@kolamui/schema";
import type { Browser, BrowserContext, Locator, Page } from "playwright";
import type { Context } from "../context";
import { readLock } from "../project/config";
import { runHeaders, verboseFetch } from "../resolve";
import { freePort, type PreviewOptions, type PreviewServer, startPreview } from "./preview";
import type { RegistryProject } from "./project";

export interface RenderLine {
  item: string;
  text: string;
}

export interface RenderResult {
  /** Why the render checks didn't run; they are skipped with a ! line. */
  skipped?: string;
  items: number;
  labels: RenderLine[];
  contrast: RenderLine[];
  primitives: RenderLine[];
  motion: RenderLine[];
  /** Problems that don't fail the checks, such as Radix files that couldn't be fetched. */
  notes: string[];
}

interface CardInfo {
  index: number;
  item: string;
  state: string;
  mode: string;
  label: string;
}

const SKIPPED = "Render checks skipped. Run npx playwright install chromium to run them.";
const NO_PACKAGES =
  "Render checks skipped. Run npm install -D playwright axe-core, then npx playwright install chromium to run them.";

/** Resolves a module from the registry project first, then from the CLI's own install. */
function resolveOptional(root: string, specifier: string): string | undefined {
  for (const base of [path.join(root, "package.json"), import.meta.url]) {
    try {
      return createRequire(base).resolve(specifier);
    } catch {
      // Try the next place.
    }
  }
  return undefined;
}

type Chromium = { launch(options?: { headless?: boolean }): Promise<Browser> };

async function loadChromium(root: string): Promise<Chromium | undefined> {
  const resolved = resolveOptional(root, "playwright");
  if (!resolved) return undefined;
  try {
    const module = (await import(pathToFileURL(resolved).href)) as {
      chromium?: Chromium;
      default?: { chromium?: Chromium };
    };
    return module.chromium ?? module.default?.chromium;
  } catch {
    return undefined;
  }
}

async function previewFiles(root: string): Promise<string[]> {
  const entries = await readdir(path.join(root, "previews")).catch(() => []);
  return entries.filter((file) => file.endsWith(".preview.tsx"));
}

/**
 * Renders every preview in Chromium (Playwright, an optional peer) and checks it: axe for labels,
 * roles and contrast in light and dark; reduced motion; and, for items that list both primitives,
 * the same focus order, keyboard handling and accessible names on Base UI and on Radix.
 */
export async function renderChecks(
  ctx: Context,
  project: RegistryProject,
  built: CheckResult,
): Promise<RenderResult> {
  const manifest = built.manifest ?? project.manifest;
  const result: RenderResult = {
    items: manifest?.items.length ?? 0,
    labels: [],
    contrast: [],
    primitives: [],
    motion: [],
    notes: [],
  };
  if (!manifest) return { ...result, skipped: SKIPPED };
  const chromium = await loadChromium(project.root);
  const axePath = resolveOptional(project.root, "axe-core/axe.min.js");
  if (!chromium || !axePath) return { ...result, skipped: NO_PACKAGES };
  let browser: Browser;
  try {
    browser = await chromium.launch({ headless: true });
  } catch {
    return { ...result, skipped: SKIPPED };
  }
  const servers: PreviewServer[] = [];
  try {
    if ((await previewFiles(project.root)).length === 0) return result;
    const axeSource = await readFile(axePath, "utf8");
    const base = await startOnFreePort({
      root: project.root,
      manifest,
      config: project.config,
      port: 4500,
      name: "check",
    });
    servers.push(base);
    const page = await openPreview(browser, base.url);
    const cards = await cardsOn(page);
    await axeChecks(page, cards, axeSource, result);
    await motionChecks(browser, page, base.url, cards, result);
    await page.context().close();

    const both = built.items.filter(
      (item) => item.primitives?.includes("base-ui") && item.primitives.includes("radix"),
    );
    const compared = both.filter((item) => cards.some((card) => card.item === item.name));
    if (compared.length > 0) {
      const overrides = await radixOverrides(ctx, project, built, result);
      const radix = await startOnFreePort({
        root: project.root,
        manifest,
        config: project.config,
        port: base.port + 1,
        name: "check-radix",
        overrides,
      });
      servers.push(radix);
      await primitiveChecks(browser, base.url, radix.url, cards, compared, result);
    }
  } finally {
    await Promise.all(servers.map((server) => server.close()));
    await browser.close();
  }
  return result;
}

/**
 * Starts a preview on the first free port from `options.port`, moving on when another run takes
 * the port between the check and the start.
 */
async function startOnFreePort(options: PreviewOptions): Promise<PreviewServer> {
  let port = options.port;
  for (let attempt = 0; ; attempt++) {
    port = await freePort(port);
    try {
      return await startPreview({ ...options, port });
    } catch (error) {
      if (attempt >= 4) throw error;
      port += 1;
    }
  }
}

async function openPreview(browser: Browser | BrowserContext, url: string): Promise<Page> {
  const page = await browser.newPage();
  await page.goto(url);
  await page.waitForSelector("html[data-kolam-ready]", { timeout: 60_000 });
  return page;
}

function cardsOn(page: Page): Promise<CardInfo[]> {
  return page.$$eval("[data-preview-card]", (elements) =>
    elements.map((element, index) => ({
      index,
      item: element.getAttribute("data-item") ?? "",
      state: element.getAttribute("data-state") ?? "",
      mode: element.getAttribute("data-mode") ?? "",
      label: element.querySelector("[data-preview-label]")?.textContent ?? "",
    })),
  );
}

interface AxeViolation {
  id: string;
  help: string;
  nodes: { target: string[]; ratio?: number; expected?: string }[];
}

async function axeChecks(
  page: Page,
  cards: CardInfo[],
  axeSource: string,
  result: RenderResult,
): Promise<void> {
  await page.addScriptTag({ content: axeSource });
  const seen = new Set<string>();
  for (const card of cards) {
    const violations = (await page.evaluate(async (index) => {
      const body = document.querySelectorAll("[data-preview-body]")[index];
      const axe = (
        window as unknown as {
          axe: { run(context: unknown, options: unknown): Promise<{ violations: never[] }> };
        }
      ).axe;
      const run = await axe.run(body, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
        resultTypes: ["violations"],
      });
      return run.violations.map(
        (v: {
          id: string;
          help: string;
          nodes: {
            target: string[];
            any: { data?: { contrastRatio?: number; expectedContrastRatio?: string } }[];
          }[];
        }) => ({
          id: v.id,
          help: v.help,
          nodes: v.nodes.map((n) => ({
            target: n.target,
            ratio: n.any[0]?.data?.contrastRatio,
            expected: n.any[0]?.data?.expectedContrastRatio,
          })),
        }),
      );
    }, card.index)) as AxeViolation[];
    for (const violation of violations) {
      const key = `${card.item}:${card.mode}:${violation.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const node = violation.nodes[0];
      const target = node?.target.join(" ") ?? "";
      if (violation.id === "color-contrast") {
        const ratio = node?.ratio ? `${node.ratio}:1` : "too low";
        result.contrast.push({
          item: card.item,
          text: `${card.item} · ${card.label}: contrast ${ratio} is below ${node?.expected ?? "4.5:1"} (${target}).`,
        });
      } else {
        result.labels.push({
          item: card.item,
          text: `${card.item} · ${card.label}: ${violation.help} (${violation.id}, ${target}).`,
        });
      }
    }
  }
}

interface Motion {
  element: string;
  animation: string;
  transition: string;
}

/** Animations and movement transitions in each card, keyed by the element's position. */
async function motionOf(page: Page): Promise<Motion[][]> {
  return page.$$eval("[data-preview-body]", (bodies) => {
    const moving =
      /(^|,\s*)(all|transform|translate|scale|rotate|top|left|right|bottom|inset|width|height|margin)/;
    return bodies.map((body) => {
      const found: Motion[] = [];
      const walk = (element: Element, trail: string) => {
        const style = getComputedStyle(element);
        const durations = (value: string) =>
          value.split(",").some((part) => Number.parseFloat(part) > 0.01);
        const animation =
          style.animationName !== "none" && durations(style.animationDuration)
            ? `${style.animationName} ${style.animationDuration}`
            : "";
        const transition =
          durations(style.transitionDuration) && moving.test(style.transitionProperty)
            ? `${style.transitionProperty} ${style.transitionDuration}`
            : "";
        if (animation || transition) found.push({ element: trail, animation, transition });
        Array.from(element.children).forEach((child, i) => {
          walk(child, `${trail}/${i}`);
        });
      };
      walk(body, "");
      return found;
    });
  });
}

/**
 * An element that animates or moves exactly the same way with reduced motion on ignores the
 * person's setting. Colour and opacity changes are fine.
 */
async function motionChecks(
  browser: Browser,
  page: Page,
  url: string,
  cards: CardInfo[],
  result: RenderResult,
): Promise<void> {
  const normal = await motionOf(page);
  if (normal.every((list) => list.length === 0)) return;
  const reducedContext = await browser.newContext({ reducedMotion: "reduce" });
  const reduced = await motionOf(await openPreview(reducedContext, url));
  await reducedContext.close();
  const seen = new Set<string>();
  for (const card of cards) {
    for (const motion of normal[card.index] ?? []) {
      const same = (reduced[card.index] ?? []).find(
        (other) =>
          other.element === motion.element &&
          ((motion.animation && other.animation === motion.animation) ||
            (motion.transition && other.transition === motion.transition)),
      );
      if (!same || seen.has(card.item)) continue;
      seen.add(card.item);
      result.motion.push({
        item: card.item,
        text: `${card.item} · ${card.label} still moves with reduced motion on (${same.animation || same.transition}).`,
      });
    }
  }
}

/**
 * The Radix files to render in place of the Base UI ones: each item's own `variants.radix` files,
 * and the Radix files of Kolam items installed with Base UI (fetched at their locked version).
 */
async function radixOverrides(
  ctx: Context,
  project: RegistryProject,
  built: CheckResult,
  result: RenderResult,
): Promise<Record<string, string>> {
  const overrides: Record<string, string> = {};
  for (const item of built.items) {
    const sources = built.sources.get(item.name);
    for (const file of item.variants?.radix?.files ?? []) {
      const base = item.files.find((f) => f.target === file.target && f.path === file.path);
      const from = base && sources?.get(sourceKey(base));
      if (from) overrides[await realFile(path.join(project.root, from))] = file.content;
    }
  }
  const lock = await readLock(project.root).catch(() => undefined);
  const config = project.config ?? kolamJson.parse({ tailwind: { css: "app.css" } });
  const resolved = resolveRegistry({ url: ctx.options.registry, env: ctx.env });
  const kolam = { ...resolved, headers: { ...resolved.headers, ...runHeaders(ctx) } };
  for (const [id, locked] of Object.entries(lock?.items ?? {})) {
    if (locked.registry !== "kolam" || locked.primitives !== "base-ui") continue;
    let item: RegistryItem;
    try {
      item = await fetchItem(kolam, id, { version: locked.version, fetch: verboseFetch(ctx) });
    } catch {
      result.notes.push(`Couldn't fetch the Radix files of ${id}, so it renders with Base UI.`);
      continue;
    }
    if (!item.variants?.radix) continue;
    for (const file of await planItemFiles(item, project.root, {
      ...config,
      primitives: "radix",
    })) {
      const target = await realFile(path.join(project.root, file.path));
      overrides[target] = Buffer.from(file.content).toString("utf8");
    }
  }
  return overrides;
}

interface Behaviour {
  names: string;
  focus: string[];
  keys: string[];
}

async function behaviourOf(browser: Browser, url: string, index: number): Promise<Behaviour> {
  // Reduced motion settles animated values at once, so both renders are compared at rest.
  const context = await browser.newContext({ reducedMotion: "reduce" });
  try {
    const page = await openPreview(context, url);
    const body = page.locator("[data-preview-body]").nth(index);
    const names = await settled(body);
    const focus = await focusOrder(page, index);
    const keys: string[] = [];
    for (let stop = 0; stop < Math.min(focus.length, 8); stop++) {
      await page.reload();
      await page.waitForSelector("html[data-kolam-ready]", { timeout: 60_000 });
      await tabTo(page, index, stop);
      await page.keyboard.press("Enter");
      await page.waitForTimeout(50);
      keys.push(await settled(page.locator("[data-preview-body]").nth(index)));
    }
    return { names, focus, keys };
  } finally {
    await context.close();
  }
}

/** The accessibility tree of a card once it stops changing. */
async function settled(body: Locator): Promise<string> {
  let last = await body.ariaSnapshot();
  for (let i = 0; i < 20; i++) {
    await body.page().waitForTimeout(100);
    const next = await body.ariaSnapshot();
    if (next === last) return next;
    last = next;
  }
  return last;
}

/** A path with symbolic links resolved, as the preview server sees it. */
async function realFile(file: string): Promise<string> {
  return realpath(file).catch(async () =>
    path.join(
      await realpath(path.dirname(file)).catch(() => path.dirname(file)),
      path.basename(file),
    ),
  );
}

/** Puts focus just before a card, so Tab walks into it. */
async function focusBefore(page: Page, index: number): Promise<void> {
  await page.evaluate((i) => {
    const body = document.querySelectorAll("[data-preview-body]")[i] as HTMLElement;
    const start = document.createElement("span");
    start.tabIndex = -1;
    start.setAttribute("data-kolam-start", "");
    body.before(start);
    start.focus();
  }, index);
}

async function activeIn(page: Page, index: number): Promise<string | null> {
  return page.evaluate((i) => {
    const body = document.querySelectorAll("[data-preview-body]")[i];
    const active = document.activeElement;
    if (!body || !active || !body.contains(active)) return null;
    const role = active.getAttribute("role") ?? active.tagName.toLowerCase();
    const name = active.getAttribute("aria-label") ?? active.textContent?.trim().slice(0, 60) ?? "";
    return `${role} "${name}"`;
  }, index);
}

async function focusOrder(page: Page, index: number): Promise<string[]> {
  await focusBefore(page, index);
  const order: string[] = [];
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press("Tab");
    const active = await activeIn(page, index);
    if (!active) break;
    order.push(active);
  }
  return order;
}

async function tabTo(page: Page, index: number, stop: number): Promise<void> {
  await focusBefore(page, index);
  for (let i = 0; i <= stop; i++) await page.keyboard.press("Tab");
}

async function primitiveChecks(
  browser: Browser,
  baseUrl: string,
  radixUrl: string,
  cards: CardInfo[],
  items: RegistryItem[],
  result: RenderResult,
): Promise<void> {
  for (const item of items) {
    for (const card of cards.filter((c) => c.item === item.name && c.mode === "light")) {
      const base = await behaviourOf(browser, baseUrl, card.index);
      const radix = await behaviourOf(browser, radixUrl, card.index);
      const differs = [
        base.focus.join("|") !== radix.focus.join("|") ? "focus order" : "",
        base.keys.join("|") !== radix.keys.join("|") ? "keyboard handling" : "",
        base.names !== radix.names ? "accessible names" : "",
      ].filter(Boolean);
      if (differs.length > 0) {
        result.primitives.push({
          item: item.name,
          text: `${item.name} · ${card.state}: ${differs.join(", ")} ${differs.length === 1 && differs[0] !== "accessible names" ? "differs" : "differ"} between Base UI and Radix.`,
        });
      }
    }
  }
}
