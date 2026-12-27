// A pen draws the logo's own lines, a bright nib at its tip, and the logo fills in behind it. After
// that the lines light up again round the pointer.
import { tokenEase, tokenMs } from "../../system/spring-curve";
import type { LightStyle } from "./logo-light.engine";

/** A letter's outline is shorter than this many times its size, so one dash covers it. */
const letterLength = 5;

/** Every shape in the lines, with how long its line is in the units it is drawn in. */
const shapesOf = (lines: Element) =>
  [
    ...lines.querySelectorAll<SVGGraphicsElement>(
      "path, circle, ellipse, rect, line, polyline, polygon, text",
    ),
  ]
    .filter((shape) => !shape.closest("defs, clipPath, mask"))
    .map((shape) => {
      const own = shape as Partial<SVGGeometryElement> & SVGGraphicsElement;
      const long =
        shape.localName === "text"
          ? letterLength * Number.parseFloat(getComputedStyle(shape).fontSize)
          : own.getTotalLength?.();
      return { shape, long: long || 1 };
    });

/** The pen is as thick on every logo, whatever units it is drawn in. */
export const setPen = (lines: HTMLElement, px: number) => {
  for (const svg of lines.querySelectorAll("svg")) {
    const wide = svg.viewBox?.baseVal?.width;
    const shown = svg.getBoundingClientRect().width;
    svg.style.setProperty("--logo-pen", String(wide && shown ? (px * wide) / shown : px));
  }
};

/** Draws the lines on, then fades the logo in and the lines out. Returns what ends it early. */
export const drawOn = (root: HTMLElement, speed: number, done?: () => void): (() => void) => {
  const [logo, lines] = ["logo", "lines"].map((part) =>
    root.querySelector<HTMLElement>(`[data-part="${part}"]`),
  );
  if (!logo || !lines || typeof lines.animate !== "function") return () => {};
  setPen(lines, 1.75);
  const time = (tokenMs(root, "--duration-trace", 1200) * 1.25) / speed;
  const ease = tokenEase(root, "--ease-in-out", "ease-in-out");
  const shapes = shapesOf(lines);
  const running: Animation[] = [];
  const extra: Element[] = [];
  const late = shapes.length > 1 ? Math.min(0.35, 0.08 * shapes.length) : 0;
  shapes.forEach(({ shape, long }, i) => {
    const timing = {
      duration: time * (1 - late),
      delay: shapes.length > 1 ? (time * late * i) / (shapes.length - 1) : 0,
      easing: ease,
      fill: "both" as const,
    };
    // A shade longer than the line, so no speck of its start shows while it waits.
    const all = long * 1.01;
    running.push(
      shape.animate(
        [
          { strokeDasharray: `${all} ${all}`, strokeDashoffset: `${all}` },
          { strokeDasharray: `${all} ${all}`, strokeDashoffset: "0" },
        ],
        timing,
      ),
    );
    // The nib: a short piece of the second colour at the tip of the line.
    const nib = shape.cloneNode(true) as SVGGraphicsElement;
    const dash = long * (shape.localName === "text" ? 0.012 : 0.05);
    nib.removeAttribute("id");
    nib.style.setProperty("--logo-ink", "var(--logo-ink-2)");
    nib.style.setProperty("--logo-pen", "calc(var(--logo-nib) * 1px)");
    shape.after(nib);
    extra.push(nib);
    running.push(
      nib.animate(
        [
          { strokeDasharray: `${dash} ${all * 2}`, strokeDashoffset: `${dash}`, opacity: 1 },
          { opacity: 1, offset: 0.9 },
          { strokeDasharray: `${dash} ${all * 2}`, strokeDashoffset: `${dash - all}`, opacity: 0 },
        ],
        timing,
      ),
    );
  });
  for (const svg of lines.querySelectorAll("svg"))
    svg.style.setProperty(
      "--logo-nib",
      String(2 * Number(svg.style.getPropertyValue("--logo-pen"))),
    );
  running.push(
    logo.animate([{ opacity: 0 }, { opacity: 0, offset: 0.62 }, { opacity: 1 }], {
      duration: time * 1.25,
      fill: "backwards",
    }),
    lines.animate([{ opacity: 1 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], {
      duration: time * 1.4,
      fill: "both",
    }),
  );
  lines.dataset.drawing = "";
  const end = () => {
    for (const animation of running) animation.cancel();
    for (const nib of extra) nib.remove();
    delete lines.dataset.drawing;
    done?.();
  };
  running.at(-1)?.finished.then(end, () => {});
  return end;
};

/** The lines round the pointer: a soft window over them that opens where it is. */
export const createTraceLight = (lines: HTMLElement): LightStyle => ({
  prepare({ look }) {
    if (lines.dataset.drawing === undefined) setPen(lines, 1.5 + 1.5 * look.strength);
  },
  frame({ look, x, y, open }) {
    if (lines.dataset.drawing !== undefined) return false;
    const { style } = lines;
    if (open === 0) {
      style.opacity = "0";
      return false;
    }
    const size = look.radius * (0.4 + 0.6 * open);
    const window_ = `radial-gradient(circle ${size.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px, black 35%, transparent)`;
    style.maskImage = window_;
    style.setProperty("-webkit-mask-image", window_);
    style.opacity = String(open * Math.min(1, look.strength * 1.5));
    return false;
  },
  release() {
    for (const name of ["opacity", "mask-image", "-webkit-mask-image"])
      lines.style.removeProperty(name);
  },
});
