// Glossy squares on a grid that light up under the pointer. Neighbours melt into one shape, and as
// they cool each one shrinks and pulls away with a neck between them.
import { clamp, inkOf, type Rgb, scatter } from "../../lib/background/background";
import { withPen } from "./pulli-trail.engine";

interface Cell {
  col: number;
  row: number;
  age: number;
}

export const createPixel = withPen((pen) => {
  const cells = new Map<string, Cell>();
  let last: { x: number; y: number } | undefined;

  return {
    begin() {
      cells.clear();
      last = undefined;
    },
    frame(scene, seconds) {
      const { look, head, pointer, color, color2 } = scene;
      const { size } = look;
      const life = look.length * 1.3;
      for (const [key, cell] of cells) {
        cell.age += seconds;
        if (cell.age > life) cells.delete(key);
      }
      const moved = !last || Math.hypot(head.x - last.x, head.y - last.y) > 0.5;
      if (moved && pointer.rested < 0.5) {
        // Every cell the pointer crossed, and now and then the one beside it.
        const from = last ?? head;
        const steps = Math.min(
          60,
          Math.ceil(Math.hypot(head.x - from.x, head.y - from.y) / (size / 2)) + 1,
        );
        for (let i = 1; i <= steps; i++) {
          const x = from.x + ((head.x - from.x) * i) / steps;
          const y = from.y + ((head.y - from.y) * i) / steps;
          const [col, row] = [Math.floor(x / size), Math.floor(y / size)];
          const seed = col * 131 + row * 17;
          const beside: [number, number][] = [[col, row]];
          if (scatter(seed, 1) > 0.45) beside.push([col + (scatter(seed, 2) > 0.5 ? 1 : -1), row]);
          if (scatter(seed, 3) > 0.55) beside.push([col, row + (scatter(seed, 4) > 0.5 ? 1 : -1)]);
          beside.forEach(([c, r], n) => {
            const key = `${c} ${r}`;
            const late = n === 0 ? 0 : 0.16 * life;
            const cell = cells.get(key);
            if (!cell) cells.set(key, { col: c, row: r, age: late });
            else cell.age = Math.min(cell.age, Math.max(late, 0.08));
          });
        }
        last = { x: head.x, y: head.y };
      }
      if (cells.size === 0) return false;

      /** How big a square is, as a share of its cell: it pops up, holds, then shrinks. */
      const bigness = ({ age }: Cell) => {
        const up = clamp(age / 0.08, 0, 1);
        const down = clamp((age / life - 0.3) / 0.7, 0, 1);
        return (0.55 + 0.45 * up) * (1 - down ** 1.7);
      };
      pen.beginPath();
      for (const cell of cells.values()) {
        const share = bigness(cell);
        const side = size * share + (share > 0.98 ? 0.4 : 0);
        const [x, y] = [(cell.col + 0.5) * size, (cell.row + 0.5) * size];
        const near = (dc: number, dr: number) => cells.get(`${cell.col + dc} ${cell.row + dr}`);
        // A corner is round only where nothing touches it.
        const bend = side * (0.26 + 0.24 * (1 - share));
        const corner = (dc: number, dr: number) =>
          near(dc, 0) || near(0, dr) ? 0.2 * (1 - share) * side : bend;
        roundBox(x - side / 2, y - side / 2, side, side, [
          corner(-1, -1),
          corner(1, -1),
          corner(1, 1),
          corner(-1, 1),
        ]);
        for (const [dc, dr] of [
          [1, 0],
          [0, 1],
        ] as const) {
          const next = near(dc, dr);
          if (!next) continue;
          const other = bigness(next) * size;
          const least = Math.min(side, other);
          // The neck thins faster than the squares, then lets go.
          const neck = least * clamp((least / size - 0.4) / 0.5, 0, 1);
          if (neck <= 0) continue;
          bridge(x, y, dc, dr, side, other, neck);
        }
      }
      const reach = Math.max(80, size * 9);
      const paint = pen.createRadialGradient(head.x, head.y, 0, head.x, head.y, reach);
      paint.addColorStop(0, inkOf(color));
      paint.addColorStop(1, inkOf(color2));
      pen.fillStyle = paint;
      pen.fill("nonzero");
      gloss(scene.palette.dark ? scene.palette.text : scene.palette.ground);
      return true;

      function roundBox(
        left: number,
        top: number,
        wide: number,
        high: number,
        [a, b, c, d]: readonly [number, number, number, number],
      ) {
        pen.moveTo(left + a, top);
        pen.lineTo(left + wide - b, top);
        pen.quadraticCurveTo(left + wide, top, left + wide, top + b);
        pen.lineTo(left + wide, top + high - c);
        pen.quadraticCurveTo(left + wide, top + high, left + wide - c, top + high);
        pen.lineTo(left + d, top + high);
        pen.quadraticCurveTo(left, top + high, left, top + high - d);
        pen.lineTo(left, top + a);
        pen.quadraticCurveTo(left, top, left + a, top);
        pen.closePath();
      }

      /** The neck between a square and the next one, waisted in its middle. */
      function bridge(
        x: number,
        y: number,
        dc: number,
        dr: number,
        side: number,
        other: number,
        neck: number,
      ) {
        const at = (along: number, across: number): [number, number] => [
          x + dc * along + dr * across,
          y + dr * along + dc * across,
        ];
        const [start, end] = [side * 0.3, size - other * 0.3];
        const middle = (start + end) / 2;
        const [a, b] = [side / 2, other / 2];
        // Drawn the same way round as the squares, so the shapes add up instead of cutting out.
        const way = dc ? 1 : -1;
        pen.moveTo(...at(start, -a * way));
        pen.quadraticCurveTo(...at(middle, -(neck / 2) * way), ...at(end, -b * way));
        pen.lineTo(...at(end, b * way));
        pen.quadraticCurveTo(...at(middle, (neck / 2) * way), ...at(start, a * way));
        pen.closePath();
      }

      /** The shine: a bright lip along each square's top, and a spot of light in its corner. */
      function gloss(light: Rgb) {
        for (const cell of cells.values()) {
          const share = bigness(cell);
          if (share < 0.3) continue;
          const side = size * share;
          const [left, top] = [
            (cell.col + 0.5) * size - side / 2,
            (cell.row + 0.5) * size - side / 2,
          ];
          const shine = pen.createLinearGradient(0, top, 0, top + side * 0.62);
          shine.addColorStop(0, inkOf(light, 0.5 * share));
          shine.addColorStop(1, inkOf(light, 0));
          pen.fillStyle = shine;
          pen.beginPath();
          const [inset, bend] = [side * 0.1, side * 0.2];
          roundBox(left + inset, top + inset * 0.8, side - inset * 2, side * 0.5, [
            bend,
            bend,
            bend,
            bend,
          ]);
          pen.fill();
          pen.fillStyle = inkOf(light, 0.75 * share);
          pen.beginPath();
          pen.arc(left + side * 0.27, top + side * 0.27, side * 0.065, 0, Math.PI * 2);
          pen.fill();
        }
      }
    },
  };
});
