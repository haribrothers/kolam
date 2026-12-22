import { CardDescription, CardHeader, CardTitle } from "../card";
import { EdgeGlow } from ".";

/** How the artwork moves. It runs only while its card has `data-playing`, and rests drawn in full. */
const artKeyframes = [
  "@keyframes edge-art-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}",
  "@keyframes edge-art-dot{from{transform:scale(0)}to{transform:scale(1)}}",
  "@keyframes edge-art-flame{0%,to{transform:skewX(0) scaleY(1)}30%{transform:skewX(-5deg) scaleY(1.08)}65%{transform:skewX(4deg) scaleY(.95)}}",
  "@keyframes edge-art-halo{0%,to{transform:scale(1);opacity:.5}50%{transform:scale(1.12);opacity:.9}}",
  "@keyframes edge-art-shuttle{0%,to{transform:translateX(-46px)}50%{transform:translateX(46px)}}",
  "@keyframes edge-art-weft{from{stroke-dashoffset:0}to{stroke-dashoffset:-16}}",
].join("");

const art = "block h-36 w-full bg-muted [&_*]:[transform-box:fill-box] [&_*]:origin-center";

const kolamLine =
  "M-33 -24C-33 -30 -30 -33 -24 -33C-15 -33 -15 -21 -12 -12C-9 -3 -9 9 0 9C9 9 9 -3 12 -12C15 -21 15 -33 24 -33C30 -33 33 -30 33 -24C33 -15 21 -15 12 -12C3 -9 -9 -9 -9 0C-9 9 3 9 12 12C21 15 33 15 33 24C33 30 30 33 24 33C15 33 15 21 12 12C9 3 9 -9 0 -9C-9 -9 -9 3 -12 12C-15 21 -15 33 -24 33C-30 33 -33 30 -33 24C-33 15 -21 15 -12 12C-3 9 9 9 9 0C9 -9 -3 -9 -12 -12C-21 -15 -33 -15 -33 -24";

/** One unbroken line round nine dots, which draws itself over a faint one that stays. */
export function KolamLineArt() {
  const dots = [-24, 0, 24].flatMap((x) => [-24, 0, 24].map((y) => [x, y] as const));
  return (
    <svg aria-hidden="true" viewBox="-80 -48 160 96" className={art}>
      <style href="edge-glow-art" precedence="default">
        {artKeyframes}
      </style>
      <g className="fill-accent opacity-25">
        {dots.map(([x, y]) => (
          <circle key={`${x},${y}`} cx={x} cy={y} r="2" />
        ))}
      </g>
      <path
        d={kolamLine}
        className="fill-none stroke-accent opacity-25 [stroke-linecap:round] [stroke-width:1.6]"
      />
      <g className="fill-accent">
        {dots.map(([x, y], index) => (
          <circle
            key={`${x},${y}`}
            cx={x}
            cy={y}
            r="2"
            className="group-data-playing/edge:animate-[edge-art-dot_var(--duration-slow)_var(--ease-enter)_backwards]"
            style={{ animationDelay: `calc(var(--stagger) * ${index})` }}
          />
        ))}
      </g>
      <path
        pathLength="1"
        d={kolamLine}
        className="fill-none stroke-accent [stroke-dasharray:1] [stroke-linecap:round] [stroke-width:1.6] group-data-playing/edge:animate-[edge-art-draw_calc(var(--duration-loop)*1.6)_var(--ease-in-out)_backwards]"
      />
    </svg>
  );
}

/** An oil lamp whose flame leans in a slow draught. */
export function OilLampArt() {
  return (
    <svg aria-hidden="true" viewBox="-80 -48 160 96" className={art}>
      <defs>
        <radialGradient id="edge-art-glow">
          <stop offset="0" stopColor="var(--chart-4)" stopOpacity="0.55" />
          <stop offset="1" stopColor="var(--chart-4)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle
        cy="-6"
        r="42"
        fill="url(#edge-art-glow)"
        className="opacity-50 group-data-playing/edge:animate-[edge-art-halo_calc(var(--duration-loop)*1.5)_var(--ease-in-out)_infinite]"
      />
      <g className="!origin-bottom group-data-playing/edge:animate-[edge-art-flame_var(--duration-loop)_var(--ease-in-out)_infinite]">
        <path
          d="M0 -30C9 -17 11 -10 11 -4C11 4 6 9 0 9C-6 9 -11 4 -11 -4C-11 -10 -9 -17 0 -30Z"
          className="fill-chart-4"
        />
        <path
          d="M0 -13C5 -6 5.5 -3 5.5 0C5.5 5 3 8 0 8C-3 8 -5.5 5 -5.5 0C-5.5 -3 -5 -6 0 -13Z"
          className="fill-(--media-foreground) opacity-80"
        />
      </g>
      <path
        d="M-34 9C-22 13 22 13 34 9C31 25 18 32 0 32C-18 32 -31 25 -34 9Z"
        className="fill-surface stroke-chart-4 [stroke-linejoin:round] [stroke-width:1.6]"
      />
      <path
        d="M-14 38H14M-6 32V38M6 32V38"
        className="stroke-chart-4 [stroke-linecap:round] [stroke-width:1.6]"
      />
      <g className="fill-chart-4">
        {[-18, -9, 0, 9, 18].map((x) => (
          <circle key={x} cx={x} cy={21 - Math.abs(x) / 9} r="1.4" />
        ))}
      </g>
    </svg>
  );
}

/** A loom: the weft runs through the warp behind a shuttle that goes from side to side. */
export function LoomArt() {
  return (
    <svg aria-hidden="true" viewBox="-80 -48 160 96" className={art}>
      <g className="stroke-input [stroke-width:1.2]">
        {Array.from({ length: 15 }, (_, index) => index * 8 - 56).map((x) => (
          <path key={x} d={`M${x} -36V36`} />
        ))}
      </g>
      <g className="fill-none stroke-chart-3 [stroke-linecap:round] [stroke-width:2.4]">
        {[4, 10, 16, 22, 28].map((y, index) => (
          <path
            key={y}
            d={`M-58 ${y}H58`}
            className="[stroke-dasharray:6_10] group-data-playing/edge:animate-[edge-art-weft_var(--duration-loop)_linear_infinite]"
            style={{
              strokeDashoffset: index % 2 ? 8 : 0,
              animationDirection: index % 2 ? "reverse" : undefined,
            }}
          />
        ))}
      </g>
      <path d="M-58 -10H58" className="stroke-accent [stroke-width:1.2]" />
      <g className="translate-x-[24px] group-data-playing/edge:animate-[edge-art-shuttle_calc(var(--duration-loop)*1.5)_var(--ease-in-out)_infinite]">
        <path d="M-18 -10C-10 -17 10 -17 18 -10C10 -3 -10 -3 -18 -10Z" className="fill-accent" />
        <path
          d="M-8 -10H8"
          className="stroke-(--accent-foreground) [stroke-linecap:round] [stroke-width:1.6]"
        />
      </g>
    </svg>
  );
}

const crafts = [
  {
    art: <KolamLineArt />,
    title: "Draw at the door",
    text: "A new pattern each morning, dot by dot.",
  },
  {
    art: <OilLampArt />,
    title: "Light the evening",
    text: "Brass lamps from Kumbakonam, filled and lit.",
  },
  {
    art: <LoomArt />,
    title: "Weave your own",
    text: "Two hours at a pit loom in Kanchipuram.",
  },
];

export function EdgeGlowDemo() {
  return (
    <div className="grid w-full max-w-4xl gap-4 sm:grid-cols-3">
      {crafts.map(({ art: piece, title, text }) => (
        <EdgeGlow key={title} group art={piece} variant="interactive" href="#crafts">
          <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{text}</CardDescription>
          </CardHeader>
        </EdgeGlow>
      ))}
    </div>
  );
}
