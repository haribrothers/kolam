import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

/** How it moves. */
export const kolamBorderKeyframes =
  "@keyframes kolam-border-draw{to{stroke-dashoffset:0}}@keyframes kolam-border-dot{to{opacity:1}}";

export const kolamBorderStyles = tv({
  slots: {
    root: "group/kolam-border relative isolate overflow-hidden",
    layer: "pointer-events-none absolute inset-0 -z-10",
    band: "absolute inset-x-0 h-(--k-depth) w-full overflow-visible fill-none [stroke-linecap:round] [stroke-linejoin:round] data-[side=bottom]:bottom-0 data-[side=top]:top-0 data-[side=top]:-scale-y-100 rtl:-scale-x-100 rtl:data-[side=top]:-scale-100",
    line: [
      "[stroke-dasharray:1] [stroke-dashoffset:1]",
      "group-data-drawn/kolam-border:animate-[kolam-border-draw_var(--duration-trace)_var(--ease-in-out)_forwards]",
      "group-data-still/kolam-border:animate-none group-data-still/kolam-border:[stroke-dasharray:none]",
      "motion-reduce:animate-none motion-reduce:[stroke-dasharray:none]",
    ],
    dot: [
      "opacity-0 [stroke:none]",
      "group-data-drawn/kolam-border:animate-[kolam-border-dot_var(--duration-slow)_var(--ease-in-out)_forwards] [animation-delay:calc(var(--duration-trace)*var(--k-at))]",
      "group-data-still/kolam-border:animate-none group-data-still/kolam-border:opacity-100",
      "motion-reduce:animate-none motion-reduce:opacity-100",
    ],
  },
});

export interface KolamBorderProps extends Omit<ComponentProps<"div">, "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "doorstep"
   */
  preset?: "doorstep" | "lotus-pond" | "temple-sari" | "indigo-hem";
  /** The edge it runs along. */
  side?: "bottom" | "top" | "both";
  /** A line that winds round dots, a row of lotuses, or stepped temple spires. */
  pattern?: "sikku" | "lotus" | "temple";
  /** How deep the band is, in px. */
  depth?: number;
  /** How thick the line is, in px. */
  lineWidth?: number;
  /** The line: a theme colour, or any CSS colour. */
  color?: ColorToken | CssColor;
  /** The dots the line winds round. */
  dotColor?: ColorToken | CssColor;
  /** How strong the border is. */
  strength?: number;

  /** How far the border is softened behind content marked data-quiet, so text there stays readable. "clear" softens further; "off" leaves the text unprotected. */
  quietZone?: "soft" | "clear" | "off";
  /** How far the quiet zone reaches past the marked content, in px: 0 to 96. */
  quietPadding?: number;
  /** How far the border takes to come back to full strength, in px: 0 to 240. */
  quietFeather?: number;
  /** The quiet zone's outline. */
  quietShape?: "ellipse" | "box";
}

/** Everything it looks like and does, with every prop filled in. */
export type KolamBorderLook = Required<
  Pick<
    KolamBorderProps,
    "side" | "pattern" | "depth" | "lineWidth" | "color" | "dotColor" | "strength"
  >
>;

const n = (value: number) => Math.round(value * 10) / 10;

/**
 * The border along an edge `width` px long: lines that run from its start to its end, and its
 * dots. y is 0 at the inner side of the band and `depth` at the edge itself.
 */
export const borderDrawing = (
  { pattern, depth, lineWidth }: Pick<KolamBorderLook, "pattern" | "depth" | "lineWidth">,
  width: number,
): { lines: string[]; dots: [x: number, y: number, r: number][] } => {
  const inset = lineWidth + 1;
  const count = Math.max(
    1,
    Math.round(width / (depth * { sikku: 0.82, lotus: 1.5, temple: 0.9 }[pattern])),
  );
  const step = width / count;
  const units = Array.from({ length: count }, (_, index) => index);
  const [top, foot] = [inset, depth - inset];
  const deep = foot - top;
  const y = (share: number) => n(foot - deep * share);
  const x = (unit: number, share: number) => n((unit + share) * step);
  const r = Math.max(1.2, depth * 0.045);
  if (pattern === "sikku") {
    // Two lines cross between the dots and part round them, and a third loops over each crossing.
    const wave = (up: boolean) => {
      const at = (unit: number) => y((unit % 2 === 0) === up ? 0.78 : 0.08);
      return `M0 ${at(0)}${units.map((unit) => `C${x(unit, 0.5)} ${at(unit)} ${x(unit, 0.5)} ${at(unit + 1)} ${x(unit, 1)} ${at(unit + 1)}`).join("")}`;
    };
    const loops = `M0 ${y(1)}${units.map((unit) => `C${x(unit, 0.34)} ${y(1)} ${x(unit, 0.3)} ${y(0.34)} ${x(unit, 0.5)} ${y(0.34)}S${x(unit, 0.66)} ${y(1)} ${x(unit, 1)} ${y(1)}`).join("")}`;
    return {
      lines: [wave(true), wave(false), loops],
      dots: [
        ...units.map((unit): [number, number, number] => [x(unit, 0.5), y(0.82), r * 0.8]),
        ...[...units, count].map((unit): [number, number, number] => [x(unit, 0), y(0.43), r]),
      ],
    };
  }
  if (pattern === "lotus") {
    // Each lotus is one line: an outer petal, two inner ones, the middle, and back down.
    const petals = units
      .map((unit) => {
        const p = (across: number, up: number) => `${x(unit, across)} ${y(up)}`;
        return `M${p(0.5, 0.06)}C${p(0.3, 0.02)} ${p(0.1, 0.18)} ${p(0.08, 0.5)}C${p(0.22, 0.46)} ${p(0.36, 0.3)} ${p(0.5, 0.06)}C${p(0.32, 0.22)} ${p(0.2, 0.5)} ${p(0.26, 0.82)}C${p(0.4, 0.68)} ${p(0.48, 0.4)} ${p(0.5, 0.06)}C${p(0.36, 0.36)} ${p(0.4, 0.74)} ${p(0.5, 1)}C${p(0.6, 0.74)} ${p(0.64, 0.36)} ${p(0.5, 0.06)}C${p(0.52, 0.4)} ${p(0.6, 0.68)} ${p(0.74, 0.82)}C${p(0.8, 0.5)} ${p(0.68, 0.22)} ${p(0.5, 0.06)}C${p(0.64, 0.3)} ${p(0.78, 0.46)} ${p(0.92, 0.5)}C${p(0.9, 0.18)} ${p(0.7, 0.02)} ${p(0.5, 0.06)}`;
      })
      .join("");
    const water = `M0 ${y(0)}${units.map((unit) => `Q${x(unit, 0.25)} ${y(0.06)} ${x(unit, 0.5)} ${y(0)}T${x(unit, 1)} ${y(0)}`).join("")}`;
    return {
      lines: [petals, water],
      dots: [...units, count].flatMap((unit): [number, number, number][] => [
        [x(unit, 0), y(0.3), r],
        [x(unit, 0), y(0.62), r * 0.7],
        [x(unit, 0), y(0.86), r * 0.5],
      ]),
    };
  }
  // Stepped spires, one inside another, on two ruled lines.
  const spires = (inner: number) =>
    units
      .map((unit) => {
        const steps = 4;
        const half = 0.5 - inner;
        const high = 0.98 - inner * 1.7;
        const base = 0.16;
        const rise = (high - base) / steps;
        const run = half / steps;
        const climb = Array.from(
          { length: steps },
          (_, at) =>
            `V${y(base + rise * (at + 1))}H${x(unit, inner + run * (at + (at === steps - 1 ? 0.6 : 1)))}`,
        ).join("");
        const down = Array.from(
          { length: steps },
          (_, at) =>
            `H${x(unit, 1 - inner - run * (steps - at - (at === 0 ? 0.4 : 0)))}V${y(base + rise * (steps - at - 1))}`,
        ).join("");
        return `M${x(unit, inner)} ${y(base)}${climb}${down}H${x(unit, 1 - inner)}`;
      })
      .join("");
  return {
    lines: [spires(0), spires(0.2), `M0 ${y(0)}H${n(width)}`, `M0 ${y(0.1)}H${n(width)}`],
    dots: [
      ...units.map((unit): [number, number, number] => [x(unit, 0.5), y(0.34), r]),
      ...[...units, count].map((unit): [number, number, number] => [x(unit, 0), y(0.82), r * 0.8]),
    ],
  };
};
