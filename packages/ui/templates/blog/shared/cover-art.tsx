import { useId } from "react";
import { type CoverName, covers } from "./covers";
import { drawKolam } from "./kolam-lines";

/** The cover's grid: how many dots fill it across and down. */
const columns = 28;
const rows = 11;

const lineColours = ["stroke-accent", "stroke-chart-2", "stroke-chart-4"];

/**
 * A colour for each line: lines of one length share it, the longest first, so a drawing with two
 * sides alike is coloured alike too. When all are as long, they take turns.
 */
function coloursOf(lines: readonly string[]): (string | undefined)[] {
  const turns = lines.map((line) => line.split("C").length);
  const lengths = [...new Set(turns)].sort((a, b) => b - a);
  return turns.map((turn, i) => {
    const step = lengths.length === 1 ? i : lengths.indexOf(turn);
    return lineColours[step % lineColours.length];
  });
}

/**
 * A post's kolam, drawn in the theme's colours on its grid of dots. It is dark in light and dark
 * mode alike, and decoration: the title says what the post is about.
 */
export function CoverArt({ name, className }: { name: CoverName; className?: string }) {
  const grid = useId();
  const pattern = covers[name];
  const { dots, lines } = drawKolam(pattern);
  const colours = coloursOf(lines);
  // Whole cells, so the pattern's dots land on the grid's own.
  const left = Math.floor((columns - (pattern[0]?.length ?? 0)) / 2) + 0.5;
  const top = Math.floor((rows - pattern.length) / 2) + 0.5;
  return (
    <div
      data-mode="dark"
      data-slot="cover-art"
      data-cover={name}
      aria-hidden="true"
      className={`overflow-hidden rounded-card border border-border bg-surface ${className ?? ""}`}
    >
      <svg
        viewBox={`0 0 ${columns} ${rows}`}
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        focusable={false}
        className="block size-full"
      >
        <pattern id={grid} width="1" height="1" patternUnits="userSpaceOnUse">
          <circle cx="0.5" cy="0.5" r="0.055" className="fill-input" />
        </pattern>
        <rect width={columns} height={rows} fill={`url(#${grid})`} />
        <g transform={`translate(${left} ${top})`}>
          {dots.map(({ x, y }) => (
            <circle key={`${x} ${y}`} cx={x} cy={y} r="0.075" className="fill-muted-foreground" />
          ))}
          {lines.map((line, i) => (
            <path
              key={line}
              d={line}
              strokeWidth="0.085"
              strokeLinejoin="round"
              className={`fill-none ${colours[i]}`}
            />
          ))}
        </g>
      </svg>
    </div>
  );
}
