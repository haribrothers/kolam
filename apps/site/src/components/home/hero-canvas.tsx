"use client";

import { Avatar, AvatarGroup } from "@internal/ui/components/avatar";
import { Badge } from "@internal/ui/components/badge";
import { Switch } from "@internal/ui/components/switch";
import { Toast } from "@internal/ui/components/toast";
import type { CSSProperties, ReactNode } from "react";
import { floating } from "./content";
import { plainToast } from "./styles";

// The kolam on a 3 × 3 pulli grid, dots 80 apart: an outer loop, a four-petal line through the
// centre, a ring round the middle dot and one round each corner dot. Drawn in this order.
const strokes = [
  "M220 50 Q390 50 390 220 Q390 390 220 390 Q50 390 50 220 Q50 50 220 50",
  "M220 50 Q220 220 390 220 Q220 220 220 390 Q220 220 50 220 Q220 220 220 50",
  "M220 180 Q260 180 260 220 Q260 260 220 260 Q180 260 180 220 Q180 180 220 180",
];
const cornerRings = [
  { x: 140, y: 140 },
  { x: 300, y: 140 },
  { x: 300, y: 300 },
  { x: 140, y: 300 },
];
const dots = [140, 220, 300].flatMap((y) => [140, 220, 300].map((x) => ({ x, y })));

/**
 * The drawing itself. With motion it loops: the dots pop in one by one, the line traces round
 * them, the guides measure it, the line dims and the loop becomes a button, then it starts again.
 * Still, it shows all of that finished. The phone drawing is cropped to the kolam, without the
 * grid and the guides.
 */
function KolamDrawing({ compact, className }: { compact: boolean; className: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable={false}
      viewBox={compact ? "40 40 360 360" : "0 0 440 440"}
      data-slot="kolam-drawing"
      className={`home-kolam block h-auto w-full rounded-2xl border border-border bg-background ${className}`}
    >
      {compact ? null : (
        <>
          <path
            className="stroke-nav-active"
            strokeWidth="1"
            d="M0 60H440M0 140H440M0 220H440M0 300H440M0 380H440M60 0V440M140 0V440M220 0V440M300 0V440M380 0V440"
          />
          <g
            data-slot="kolam-guide"
            className="home-kolam-guide fill-none stroke-faint-foreground"
            strokeWidth="1"
          >
            <path d="M50 26H390M50 21V31M390 21V31M414 50V390M409 50H419M409 390H419" />
            <path d="M110 185V255M330 185V255" strokeDasharray="3 4" />
          </g>
          <g className="home-kolam-guide fill-muted-foreground font-mono" fontSize="11">
            <text x="220" y="18" textAnchor="middle">
              pulli 3 × 3 · 1 line · 0 lifts
            </text>
            <text x="404" y="224" textAnchor="end" transform="rotate(-90 404 224)">
              340
            </text>
            <text x="24" y="426">
              {"kolam → <Button />"}
            </text>
            <text x="416" y="426" textAnchor="end">
              --radius-xl
            </text>
          </g>
        </>
      )}
      <g
        data-slot="kolam-lines"
        className="home-kolam-lines fill-none stroke-accent"
        strokeWidth={compact ? 2.6 : 2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {strokes.map((d, index) => (
          <path
            key={d}
            data-slot="kolam-line"
            data-order={index + 1}
            className="home-kolam-line"
            pathLength={1}
            d={d}
          />
        ))}
        {cornerRings.map((ring, index) => (
          <circle
            key={`${ring.x}-${ring.y}`}
            data-slot="kolam-line"
            data-order={strokes.length + index + 1}
            className="home-kolam-line"
            pathLength={1}
            cx={ring.x}
            cy={ring.y}
            r="30"
          />
        ))}
      </g>
      <g data-slot="pulli" className="fill-foreground">
        {dots.map((dot, index) => (
          <circle
            key={`${dot.x}-${dot.y}`}
            className="home-kolam-dot"
            style={{ "--order": index } as CSSProperties}
            cx={dot.x}
            cy={dot.y}
            r={compact ? 4.5 : 4}
          />
        ))}
      </g>
      <rect
        data-slot="kolam-outline"
        className="home-kolam-outline fill-none stroke-primary"
        pathLength={1}
        x="110"
        y="190"
        width="220"
        height="60"
        rx="16"
        strokeWidth={compact ? 2.2 : 2}
      />
      <g data-slot="kolam-button" className="home-kolam-button">
        <rect className="fill-primary" x="110" y="190" width="220" height="60" rx="16" />
        <text
          x="220"
          y="227"
          textAnchor="middle"
          fontSize={compact ? 20 : 19}
          className="fill-primary-foreground font-medium font-sans"
        >
          Get started
        </text>
      </g>
    </svg>
  );
}

/** A piece floating beside the drawing. `framed` is false for a component with its own frame. */
function Chip({
  pace,
  framed = true,
  className,
  children,
}: {
  pace: Record<string, string | number>;
  framed?: boolean;
  className: string;
  children: ReactNode;
}) {
  return (
    <div
      data-slot="hero-chip"
      style={pace as CSSProperties}
      className={`home-bob absolute z-10 ${framed ? "flex items-center gap-2.5 rounded-card border border-border bg-popover px-3.5 py-2.5 text-foreground text-sm shadow-overlay" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * The hero's kolam drawing with the pieces that float beside it: four on a wide screen, two on a
 * phone. It is decorative, so assistive technology skips it and nothing inside takes focus.
 */
export function HeroCanvas() {
  return (
    <div
      data-slot="hero-canvas"
      aria-hidden="true"
      inert
      className="relative mt-3 w-full md:mt-2 md:flex md:h-[30rem] md:max-w-page md:justify-center"
    >
      <KolamDrawing compact={false} className="max-md:hidden md:w-[27.5rem]" />
      <KolamDrawing compact className="md:hidden" />

      <Chip pace={floating(9, 0, -2)} className="start-[8%] top-[7.375rem] max-md:hidden">
        <Switch size="sm" defaultChecked label="Weekly digest" />
      </Chip>
      <Chip
        framed={false}
        pace={floating(11, 3, 2)}
        className="-end-1.5 -top-3.5 md:start-[74%] md:end-auto md:top-24"
      >
        <Toast variant="success" title="Changes saved" className={plainToast} />
      </Chip>
      <Chip pace={floating(10, 5, 1)} className="start-[12%] top-[20.625rem] max-md:hidden">
        <AvatarGroup size="sm">
          <Avatar name="Asha Kumar" seed="AK" />
          <Avatar name="Ravi Shah" seed="RS" />
          <Avatar name="Divya Menon" seed="DM" />
        </AvatarGroup>
        <span className="text-muted-foreground">3 editing</span>
      </Chip>
      <Chip
        pace={floating(8, 2, -1)}
        className="-start-1.5 -bottom-3.5 md:start-[76%] md:top-[19.75rem] md:bottom-auto"
      >
        <Badge variant="success" className="rounded-full">
          Paid
        </Badge>
        <span className="tabular-nums">$1,240.00</span>
      </Chip>
    </div>
  );
}
