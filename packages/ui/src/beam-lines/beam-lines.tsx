"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { useQuietMask } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { watchQuietZone } from "../../system/quiet-zone";
import { shareRef } from "../../system/share-ref";
import { beamLinesPresets } from "./presets";
import {
  type Beam,
  type BeamEnd,
  type BeamLinesProps,
  beamAhead,
  beamBetween,
  beamBright,
  beamCore,
  beamFlicker,
  beamKeyframes,
  beamLinesStyles,
  beamLoops,
  beamTails,
} from "./styles";

/** Where an element sits in the box, in px. */
const place = (element: Element, box: DOMRect): BeamEnd => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left - box.left + width / 2, y: top - box.top + height / 2, width, height };
};

/**
 * Light running along lines between pairs of elements, such as your product and the tools it
 * connects to. The lines sit behind the content and follow both ends as they move or change size.
 * Behind content marked `data-quiet` they are softened. They stop off screen and in a hidden tab;
 * with reduced motion each line holds its light part of the way along.
 */
export function BeamLines(props: BeamLinesProps) {
  const {
    pairs,
    style = "shafts",
    curve = 0.3,
    width = 2,
    color = "accent",
    lineColor = "border",
    speed = 1,
    reverse = false,
    quietZone = "soft",
    quietPadding = 16,
    quietFeather = 80,
    quietShape = "ellipse",
    className,
    children,
    ref,
    ...rest
  } = withPreset(props, beamLinesPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const layer = useRef<HTMLDivElement | null>(null);
  const [beams, setBeams] = useState<(Beam | null)[]>([]);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const styles = beamLinesStyles();
  const bright = `color-mix(in oklab, ${tokenColor(color)}, var(--foreground) ${beamBright}%)`;

  // The list of pairs is often written in place, so it is read afresh rather than watched.
  const latest = useRef(pairs);
  const remeasure = useRef<() => void>(() => {});
  useEffect(() => {
    latest.current = pairs;
    remeasure.current();
  });
  useEffect(() => {
    const [box, drawing] = [own.current, layer.current];
    if (!box || !drawing) return;
    const ends = () => {
      const around = box.getBoundingClientRect();
      return latest.current.map((pair) => {
        const [from, to] = pair.map((end) => end.current && place(end.current, around));
        return from && to ? ([from, to] as const) : null;
      });
    };
    let seen = "[]";
    const measure = () => {
      const next = ends().map((pair, index) => {
        if (!pair) return null;
        const [from, to] = reverse ? [pair[1], pair[0]] : pair;
        return beamBetween(from, to, Math.min(1, Math.max(0, curve)), index);
      });
      const now = JSON.stringify(next);
      if (now === seen) return;
      seen = now;
      setBeams(next);
    };
    remeasure.current = measure;
    return watchQuietZone(box, drawing, measure, ends);
  }, [curve, reverse]);

  useQuietMask(own, layer, [tokenColor(color), tokenColor(lineColor), bright], {
    quietZone,
    quietPadding,
    quietFeather,
    quietShape,
  });

  const thick = Math.min(6, Math.max(1, width));
  const rate = Math.min(2, Math.max(0.5, speed));
  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="beam-lines"
      data-still={still ? "" : undefined}
      data-paused={onScreen ? undefined : ""}
      className={styles.root({ className })}
    >
      <style href="kolam-beam" precedence="kolam">
        {beamKeyframes}
      </style>
      <div
        ref={layer}
        aria-hidden="true"
        className={styles.layer()}
        style={
          {
            "--k-every": `calc(var(--duration-loop)*${beamLoops / rate})`,
            "--k-flicker": `calc(var(--duration-loop)/${beamFlicker(rate)})`,
          } as CSSProperties
        }
      >
        <svg aria-hidden="true" className={styles.svg()} strokeLinejoin="round">
          {beams.map((beam, index) =>
            beam ? (
              // A line is its place in the list of pairs.
              <g key={index}>
                <path d={beam.path} stroke={tokenColor(lineColor)} data-beam="" />
                {style === "laser" &&
                  beamCore.laser.map(([wide, opacity]) => (
                    <path
                      key={wide}
                      d={beam.path}
                      stroke={tokenColor(color)}
                      strokeWidth={wide * thick}
                      strokeOpacity={opacity}
                    />
                  ))}
                {style === "arcs"
                  ? beam.arcs.map((arc, form) => (
                      <g
                        key={form}
                        className={styles.arc()}
                        style={
                          { "--k-ahead": -((beamAhead(index) + form / 4) % 1) } as CSSProperties
                        }
                      >
                        {beamCore.arcs.map(([wide, opacity]) => (
                          <path
                            key={wide}
                            d={arc}
                            stroke={tokenColor(color)}
                            strokeWidth={wide * thick}
                            strokeOpacity={opacity}
                          />
                        ))}
                      </g>
                    ))
                  : beamTails[style].map(([tail, wide, opacity]) => (
                      <path
                        key={tail}
                        d={beam.path}
                        pathLength={1}
                        stroke={style === "laser" ? bright : tokenColor(color)}
                        strokeWidth={wide * thick}
                        strokeOpacity={opacity}
                        className={styles.light()}
                        style={
                          { "--k-tail": tail, "--k-ahead": -beamAhead(index) } as CSSProperties
                        }
                      />
                    ))}
              </g>
            ) : null,
          )}
        </svg>
      </div>
      {children}
    </div>
  );
}
