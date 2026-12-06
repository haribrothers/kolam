"use client";

import { Avatar, AvatarGroup } from "@internal/ui/components/avatar";
import { Badge } from "@internal/ui/components/badge";
import { Switch } from "@internal/ui/components/switch";
import { Toast } from "@internal/ui/components/toast";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";

/**
 * One unbroken line around a 3 × 3 pulli grid (dots 80 apart), drawn by the diagonal sikku rule
 * with the crossings chosen so it closes into a single loop.
 */
const kolamPath =
  "M47.2 47.2Q14.4 80 47.2 100Q80 120 100 140Q120 160 140 180Q160 200 180 220Q200 240 180 272.8Q160 305.6 140 272.8Q120 240 140 220Q160 200 180 180Q200 160 220 140Q240 120 272.8 100Q305.6 80 272.8 47.2Q240 14.4 220 47.2Q200 80 220 100Q240 120 272.8 140Q305.6 160 272.8 180Q240 200 220 220Q200 240 220 272.8Q240 305.6 272.8 272.8Q305.6 240 272.8 220Q240 200 220 180Q200 160 180 140Q160 120 140 100Q120 80 140 47.2Q160 14.4 180 47.2Q200 80 180 100Q160 120 140 140Q120 160 100 180Q80 200 47.2 220Q14.4 240 47.2 272.8Q80 305.6 100 272.8Q120 240 100 220Q80 200 47.2 180Q14.4 160 47.2 140Q80 120 100 100Q120 80 100 47.2Q80 14.4 47.2 47.2Z";

const dots = [80, 160, 240].flatMap((y) => [80, 160, 240].map((x) => ({ x, y })));
/** Grid lines through the dots, across the whole canvas. */
const gridLines = [-40, 0, 80, 160, 240, 320, 360];

/**
 * pending: waiting to scroll into view (line and chips hidden, only when motion is allowed);
 * tracing: the line draws and the chips fade up; done: everything still.
 */
type TraceState = "pending" | "tracing" | "done";

/** A floating chip: the `index` sets its place in the fade-up stagger. */
function Chip({
  index,
  framed = true,
  className,
  children,
}: {
  index: number;
  /** False for a component that draws its own floating frame, such as a toast. */
  framed?: boolean;
  className: string;
  children: ReactNode;
}) {
  // The stagger between chips: three quarters of the stagger token, 30 ms at the default.
  const style = { transitionDelay: `calc(var(--stagger) * 0.75 * ${index})` } as CSSProperties;
  return (
    <div
      data-slot="hero-chip"
      style={style}
      className={`absolute z-10 ${framed ? "rounded-card border border-border bg-popover shadow-overlay" : ""} group-data-[trace=done]/canvas:transition-none group-data-[trace=tracing]/canvas:transition-[opacity,translate] group-data-[trace=tracing]/canvas:duration-(--duration-slow) group-data-[trace=tracing]/canvas:ease-enter motion-safe:group-data-[trace=pending]/canvas:translate-y-2 motion-safe:group-data-[trace=pending]/canvas:opacity-0 ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * The hero's kolam drawing: the line traces once, the first time the canvas scrolls into view,
 * and the chips around it fade up and stay. With reduced motion everything shows finished. It is
 * decorative, so assistive technology skips it and nothing inside takes focus.
 */
export function HeroCanvas() {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<TraceState>("pending");

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setState("done");
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        // A tab opened in the background finishes at once instead of tracing unseen.
        setState(document.hidden ? "done" : "tracing");
      },
      { threshold: 0.25 },
    );
    observer.observe(element);
    // Leaving the tab mid-trace completes it, so the visitor returns to the finished drawing.
    const onVisibility = () => {
      if (document.hidden) setState((current) => (current === "tracing" ? "done" : current));
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div
      ref={ref}
      data-slot="hero-canvas"
      data-trace={state}
      aria-hidden="true"
      inert
      className="group/canvas relative mx-auto mt-12 w-full max-w-md pb-6 md:mt-14 md:max-w-page md:pb-0"
    >
      {/* Without JavaScript the drawing shows finished. */}
      <noscript>
        <style>
          {
            "[data-trace] path,[data-trace] [data-slot=hero-chip]{stroke-dashoffset:0!important;opacity:1!important;translate:none!important}"
          }
        </style>
      </noscript>
      <div className="relative mx-auto aspect-[11/12] w-full max-w-[27.5rem] overflow-hidden rounded-2xl border border-border bg-background">
        <svg
          aria-hidden="true"
          viewBox="-60 -80 440 480"
          className="absolute inset-0 size-full"
          focusable={false}
        >
          <g className="stroke-border" strokeWidth="1">
            {gridLines.map((at) => (
              <line key={`v${at}`} x1={at} y1={-80} x2={at} y2={400} />
            ))}
            {gridLines.map((at) => (
              <line key={`h${at}`} x1={-60} y1={at} x2={380} y2={at} />
            ))}
          </g>
          <path
            data-slot="kolam-line"
            d={kolamPath}
            pathLength={1}
            strokeDasharray="1"
            className="fill-none stroke-accent ease-in-out group-data-[trace=done]/canvas:transition-none group-data-[trace=tracing]/canvas:transition-[stroke-dashoffset] group-data-[trace=tracing]/canvas:duration-(--duration-trace) motion-safe:group-data-[trace=pending]/canvas:[stroke-dashoffset:1]"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            onTransitionEnd={() => setState("done")}
          />
          <g data-slot="pulli" className="fill-foreground">
            {dots.map((dot) => (
              <circle key={`${dot.x}-${dot.y}`} cx={dot.x} cy={dot.y} r="4" />
            ))}
          </g>
        </svg>
        <span className="code-sm absolute start-4 top-3 text-muted-foreground">pulli 3 × 3</span>
        <span className="code-sm absolute end-4 bottom-3 text-muted-foreground">
          1 line · 0 lifts
        </span>
      </div>

      <Chip index={0} className="start-[8%] top-[24%] -rotate-1 px-3 py-2 max-md:hidden">
        <Switch size="sm" defaultChecked label="Weekly digest" />
      </Chip>
      <Chip index={1} framed={false} className="end-0 -top-4 rotate-1 md:end-[10%] md:top-[18%]">
        <Toast variant="success" title="Changes saved" className="w-auto" />
      </Chip>
      <Chip
        index={2}
        className="start-[10%] bottom-[2%] flex items-center gap-2 px-3 py-2 max-md:hidden"
      >
        <AvatarGroup size="sm">
          <Avatar name="Asha Kumar" seed="AK" />
          <Avatar name="Ravi Shah" seed="RS" />
          <Avatar name="Divya Menon" seed="DM" />
        </AvatarGroup>
        <span className="text-muted-foreground text-sm">3 editing</span>
      </Chip>
      <Chip
        index={3}
        className="start-0 bottom-0 flex -rotate-1 items-center gap-3 px-3 py-2 md:start-auto md:end-[11%] md:bottom-[10%]"
      >
        <Badge variant="success">Paid</Badge>
        <span className="text-foreground text-sm tabular-nums">$1,240.00</span>
      </Chip>
    </div>
  );
}
