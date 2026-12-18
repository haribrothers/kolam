// The quiet zone: where a background sits under text. Content marked `data-quiet` inside a
// background's box is measured, and the background is softened there just enough for the text to
// stay readable, while the rest runs at full strength. The registry build inlines what a
// background uses, so each installed file stays self-contained.

/** How far a background is softened behind the content marked `data-quiet`. */
export type QuietZoneMode = "soft" | "clear" | "off";

/** The outline of the quiet zone. */
export type QuietZoneShape = "ellipse" | "box";

/** A rectangle in CSS pixels from the background's top left corner. */
export type QuietRect = { left: number; top: number; right: number; bottom: number };

/** Red, green and blue from 0 to 255. */
export type QuietColor = readonly [number, number, number];

/** The most marked elements a background keeps quiet. */
export const maxQuietRects = 4;

/**
 * The contrast the quiet zone aims for: 4.5:1 and a little over, so rounding to 8-bit colour and
 * the feather's blending never take the text under 4.5:1.
 */
export const quietTextRatio = 4.7;

/** The share of the strength the text allows that `clear` keeps; `soft` keeps all of it. */
export const quietClearShare = 0.4;

/** Elements that count by their whole box: controls, media and anything drawn as a surface. */
export const quietSolid =
  "button, a, input, select, textarea, img, svg, video, canvas, [role], [data-slot]";

/**
 * The boxes `node` shows: the lines of its text and the whole of its controls and media, but not
 * the empty width of the blocks that hold them, so a centred headline covers only its words.
 */
export const quietBoxes = (node: Node, range: Range): DOMRect[] => {
  if (node.nodeType === Node.TEXT_NODE) {
    // A test's browser may not measure text.
    if (!node.textContent?.trim() || !range.getBoundingClientRect) return [];
    range.selectNodeContents(node);
    return [range.getBoundingClientRect()];
  }
  if (!(node instanceof Element)) return [];
  if (node.matches(quietSolid)) return [node.getBoundingClientRect()];
  return [...node.childNodes].flatMap((child) => quietBoxes(child, range));
};

/** An element as a warning names it: its tag, and its id or the first words it holds. */
export const quietName = (element: Element): string => {
  const words = element.textContent?.trim().replace(/\s+/g, " ").slice(0, 40);
  const name = element.id ? ` id="${element.id}"` : "";
  return `<${element.tagName.toLowerCase()}${name}>${words ? ` "${words}"` : ""}`;
};

/** The marked elements a warning has named, so each is named once. */
export const quietWarned = new WeakSet<Element>();

/** In development, names the marked elements past the fourth: the background stays strong there. */
export const warnQuietLimit = (rest: readonly Element[]) => {
  if (process.env.NODE_ENV === "production") return;
  const fresh = rest.filter((element) => !quietWarned.has(element));
  if (fresh.length === 0) return;
  for (const element of fresh) quietWarned.add(element);
  console.warn(
    `A background keeps at most ${maxQuietRects} elements marked data-quiet readable. Not protected: ${fresh.map(quietName).join(", ")}. Mark one element around them instead.`,
  );
};

/**
 * The rectangles the first four marked elements inside `box` cover, each grown by `padding`, and
 * the marked elements left over.
 */
export const quietPlaces = (
  box: HTMLElement,
  padding: number,
): { rects: QuietRect[]; rest: Element[] } => {
  const origin = box.getBoundingClientRect();
  const range = document.createRange();
  const found: QuietRect[] = [];
  const marked = [...box.querySelectorAll("[data-quiet]")];
  for (const [index, element] of marked.entries()) {
    if (found.length >= maxQuietRects) return { rects: found, rest: marked.slice(index) };
    const seen = (rect: DOMRect) => rect.width > 0 && rect.height > 0;
    const content = [...element.childNodes].flatMap((node) => quietBoxes(node, range)).filter(seen);
    const boxes = content.length > 0 ? content : [element.getBoundingClientRect()].filter(seen);
    if (boxes.length === 0) continue;
    found.push({
      left: Math.min(...boxes.map((rect) => rect.left)) - origin.left - padding,
      top: Math.min(...boxes.map((rect) => rect.top)) - origin.top - padding,
      right: Math.max(...boxes.map((rect) => rect.right)) - origin.left + padding,
      bottom: Math.max(...boxes.map((rect) => rect.bottom)) - origin.top + padding,
    });
  }
  return { rects: found, rest: [] };
};

/** The rectangles a background keeps quiet; in development, a warning names what is left over. */
export const quietRects = (box: HTMLElement, padding: number): QuietRect[] => {
  const { rects, rest } = quietPlaces(box, padding);
  warnQuietLimit(rest);
  return rects;
};

/**
 * How far a point lies outside a quiet rectangle, in CSS pixels, negative inside. The ellipse is
 * a rounded one (a superellipse of power four) drawn through the rectangle's corners.
 */
export const quietDistance = (
  x: number,
  y: number,
  rect: QuietRect,
  shape: QuietZoneShape,
  corner: number,
): number => {
  const halfWidth = Math.max((rect.right - rect.left) / 2, 1);
  const halfHeight = Math.max((rect.bottom - rect.top) / 2, 1);
  const across = Math.abs(x - (rect.left + rect.right) / 2);
  const down = Math.abs(y - (rect.top + rect.bottom) / 2);
  if (shape === "ellipse") {
    const wide = halfWidth * 2 ** 0.25;
    const high = halfHeight * 2 ** 0.25;
    const [u, v] = [across / wide, down / high];
    const reach = (u ** 4 + v ** 4) ** 0.25;
    const cube = Math.max(reach ** 3, 1e-4);
    const slope = Math.hypot(u ** 3 / cube / wide, v ** 3 / cube / high);
    return (reach - 1) / Math.max(slope, 1e-5);
  }
  const round = Math.min(corner, halfWidth, halfHeight);
  const dx = across - halfWidth + round;
  const dy = down - halfHeight + round;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - round;
};

/**
 * How quiet a background is at a point: 1 inside a quiet rectangle, easing to 0 across `feather`.
 * `reach` is how far what is drawn there extends from the point, so all of it counts.
 */
export const quietShare = (
  x: number,
  y: number,
  rects: readonly QuietRect[],
  zone: { shape: QuietZoneShape; padding: number; feather: number; reach?: number },
): number => {
  let share = 0;
  for (const rect of rects) {
    const distance =
      quietDistance(x, y, rect, zone.shape, Math.max(12, zone.padding * 3)) - (zone.reach ?? 0);
    const t = Math.min(1, Math.max(0, distance / Math.max(1, zone.feather)));
    share = Math.max(share, 1 - t * t * (3 - 2 * t));
  }
  return share;
};

/** The WCAG contrast of two colours, 1 to 21. */
export const quietContrast = (a: QuietColor, b: QuietColor): number => {
  const luminance = (color: QuietColor) => {
    const [r, g, blue] = color.map((channel) => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue;
  };
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

/**
 * The most opacity anything drawn in `colors` may keep behind the text: the least any of them
 * allows, and the darkest and lightest blend of them, since shades between them mix into
 * anything in between. A text colour that isn't readable on the bare background is left out.
 */
export const quietStrength = (
  background: QuietColor,
  colors: readonly QuietColor[],
  texts: readonly QuietColor[],
): number => {
  const readable = texts.filter((text) => quietContrast(text, background) >= 4.5);
  const blend = (pick: (...values: number[]) => number) =>
    [0, 1, 2].map((c) =>
      pick(...colors.map((color) => color[c] as number)),
    ) as unknown as QuietColor;
  const allowed = [...colors, blend(Math.min), blend(Math.max)].map((color) => {
    const fits = (alpha: number) => {
      const under = background.map(
        (channel, c) => channel + ((color[c] as number) - channel) * alpha,
      ) as unknown as QuietColor;
      return readable.every((text) => quietContrast(text, under) >= quietTextRatio);
    };
    if (fits(1)) return 1;
    let [low, high] = [0, 1];
    for (let step = 0; step < 12; step++) {
      const middle = (low + high) / 2;
      if (fits(middle)) low = middle;
      else high = middle;
    }
    return low;
  });
  return colors.length > 0 ? Math.min(...allowed) : 1;
};

/**
 * Reads CSS colours on `element` as red, green, blue and alpha, whatever way the theme writes
 * them. Nothing where the browser can't draw (a test, say).
 */
export const readQuietColors = (
  element: Element,
  colors: readonly string[],
): [number, number, number, number][] | undefined => {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return undefined;
  const probe = document.createElement("i");
  probe.hidden = true;
  element.append(probe);
  const read = colors.map((color) => {
    probe.style.color = color;
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = getComputedStyle(probe).color;
    context.fillRect(0, 0, 1, 1);
    const [r = 0, g = 0, b = 0, a = 0] = context.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a / 255] as [number, number, number, number];
  });
  probe.remove();
  return read;
};

/** The colour behind `element`: its own background or the nearest solid one around it. */
export const quietGround = (element: HTMLElement): string => {
  for (let node: HTMLElement | null = element; node; node = node.parentElement) {
    const color = getComputedStyle(node).backgroundColor;
    if (color && !/^(?:transparent|rgba\(.*,\s*0\)|.*\/\s*0\))$/.test(color)) return color;
  }
  return "var(--background)";
};

/**
 * The opacity a background drawn in `colors` keeps in the quiet zone of `box`, for `foreground`
 * and `muted-foreground` text. `drawing` is the background's own layer, where the colours are
 * read. Where they can't be read it keeps a fifth.
 */
export const quietKeep = (
  box: HTMLElement,
  drawing: Element,
  colors: readonly string[],
  mode: QuietZoneMode,
): number => {
  if (mode === "off") return 1;
  const read = readQuietColors(drawing, [
    quietGround(box),
    "var(--foreground)",
    "var(--muted-foreground)",
    ...colors,
  ])?.map(([r, g, b]): QuietColor => [r, g, b]);
  const [ground, text, muted, ...drawn] = read ?? [];
  const allowed = ground && text && muted ? quietStrength(ground, drawn, [text, muted]) : 0.2;
  return mode === "clear" ? allowed * quietClearShare : allowed;
};

/**
 * Calls `onChange` at once, and again, once a frame at most, when the box or a marked element
 * changes size or place, when content comes or goes, and when the theme around it changes.
 * `drawing` is the background's own layer, whose changes are left out. `also` reads anything else
 * inside whose change counts, such as the places of two elements a line joins. Returns its clean-up.
 */
export const watchQuietZone = (
  box: HTMLElement,
  drawing: Element,
  onChange: () => void,
  also?: () => unknown,
) => {
  let frame = 0;
  // Something inside changed that may have moved a marked element, or may not have.
  let onlyIfMoved = true;
  let places = "";
  const measure = () => JSON.stringify([quietPlaces(box, 0).rects, also?.()]);
  const ask = (sure: boolean) => {
    if (sure) onlyIfMoved = false;
    if (!frame) {
      frame = requestAnimationFrame(() => {
        frame = 0;
        const now = measure();
        const changed = !onlyIfMoved || now !== places;
        onlyIfMoved = true;
        places = now;
        if (changed) onChange();
      });
    }
  };
  const schedule = () => ask(true);
  const lookAgain = () => ask(false);
  const sizes = typeof ResizeObserver === "function" ? new ResizeObserver(schedule) : undefined;
  const watch = () => {
    sizes?.disconnect();
    sizes?.observe(box);
    for (const element of box.querySelectorAll("[data-quiet], [data-quiet] *")) {
      sizes?.observe(element);
    }
    // What sits beside a marked element can push it somewhere else.
    for (const element of box.querySelectorAll("*")) {
      if (!drawing.contains(element) && !element.closest("[data-quiet]")) moves?.observe(element);
    }
  };
  const moves = typeof ResizeObserver === "function" ? new ResizeObserver(lookAgain) : undefined;
  const content = new MutationObserver((records) => {
    const own = records.filter((record) => !drawing.contains(record.target));
    if (own.some((record) => record.type !== "attributes")) {
      moves?.disconnect();
      watch();
      schedule();
    } else if (own.length > 0) lookAgain();
  });
  content.observe(box, {
    childList: true,
    characterData: true,
    subtree: true,
    attributeFilter: ["class", "style", "hidden"],
  });
  // Where an animation, a transition or a scroll inside leaves them.
  const settles = ["transitionend", "animationend", "scroll"] as const;
  const settled = (event: Event) => {
    if (!(event.target instanceof Node && drawing.contains(event.target))) lookAgain();
  };
  for (const type of settles) box.addEventListener(type, settled, { capture: true, passive: true });
  const theme = new MutationObserver(schedule);
  for (let node: Element | null = box; node; node = node.parentElement) {
    theme.observe(node, {
      attributeFilter: ["class", "style", "dir", "data-mode", "data-theme", "data-look"],
    });
  }
  const system =
    typeof matchMedia === "function"
      ? ["(prefers-color-scheme: dark)", "(prefers-contrast: more)"].map((query) =>
          matchMedia(query),
        )
      : [];
  for (const query of system) query.addEventListener("change", schedule);
  window.addEventListener("resize", schedule);
  watch();
  places = measure();
  onChange();
  return () => {
    cancelAnimationFrame(frame);
    sizes?.disconnect();
    moves?.disconnect();
    for (const type of settles) box.removeEventListener(type, settled, { capture: true });
    content.disconnect();
    theme.disconnect();
    for (const query of system) query.removeEventListener("change", schedule);
    window.removeEventListener("resize", schedule);
  };
};
