"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useStage } from "../../lib/scene-3d/stage";
import { tokenColor } from "../../system/color";
import { useStill } from "../../system/effect";
import { kolamPatterns, kolamViewBox } from "../../system/kolam";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { Button } from "../button";
import { Icon } from "../icon";
import type { BadgeShared } from "./badge-swing.engine";
import { anchorShift, artShare, placeBadge } from "./place";
import { badgeSwingPresets } from "./presets";
import { type BadgeSwingProps, badgeDefaults, badgeLimits, badgeSwingStyles } from "./styles";

/** A pointer moves this far before a press is a drag, in px. */
const slop = 5;
const own = "a, button, input, select, textarea, [contenteditable]";

/** The kolam a badge shows where it has no photo. */
function Art({ pattern, className }: { pattern: "lotus" | "sikku"; className: string }) {
  const { dots, line } = kolamPatterns[pattern];
  return (
    <svg aria-hidden="true" viewBox={kolamViewBox} className={className}>
      <path d={line} fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
      {dots.map(([x, y]) => (
        <circle key={`${x} ${y}`} cx={x} cy={y} r="1.1" fill="currentColor" />
      ))}
    </svg>
  );
}

/**
 * An event badge on a woven strap. It drops in, swings and settles, and can be dragged, stretched
 * and thrown; a click or the "Turn over" button shows its back. With focus, the arrow keys nudge
 * it and Enter gives it a swing. Its words are real text, read once. With reduced motion, without
 * WebGL2 and when the drawing context is lost it hangs still.
 */
export function BadgeSwing(props: BadgeSwingProps) {
  const {
    name,
    role: title,
    event: occasion,
    photo,
    back,
    label = "Event badge",
    className,
    ref,
    ...rest
  } = withPreset<BadgeSwingProps>(props, badgeSwingPresets);
  const { look, others } = splitLook(rest, badgeDefaults, badgeLimits);
  const root = useRef<HTMLDivElement | null>(null);
  const area = useRef<HTMLDivElement | null>(null);
  const still = useStill(root);
  const [live, setLive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [turned, setTurned] = useState(false);
  const [rtl, setRtl] = useState(false);
  const hint = useId();
  useLayoutEffect(() => {
    setLive(true);
    if (root.current) setRtl(getComputedStyle(root.current).direction === "rtl");
  }, []);

  const shared = useRef<BadgeShared>({ onSide: setTurned }).current;
  const shift = anchorShift[look.anchor] * (rtl ? -1 : 1);
  const { layer, state } = useStage(
    root,
    () => import("./badge-swing.engine").then((engine) => engine.createBadge),
    { settings: { ...look, shift, paused }, shared, on: !still },
  );
  const moves = !still && state === "ready";
  useEffect(() => {
    // Where it can't swing it hangs in its first place, with no trace of the last movement.
    if (moves) return;
    for (const part of root.current?.querySelectorAll<HTMLElement>(
      '[data-part="badge"], [data-part="shadow"]',
    ) ?? [])
      part.style.removeProperty("transform");
  }, [moves]);

  const press = useRef<{ id: number; x: number; y: number; moved: boolean } | undefined>(undefined);
  const flip = () => {
    if (moves) shared.swing?.flip();
    else setTurned(!turned);
  };
  const local = (event: PointerEvent) => {
    const { left, top } = area.current?.getBoundingClientRect() ?? { left: 0, top: 0 };
    return [event.clientX - left, event.clientY - top] as const;
  };
  const letGo = (event: PointerEvent<HTMLDivElement>) => {
    const at = press.current;
    if (at?.id !== event.pointerId) return;
    press.current = undefined;
    if (at.moved) shared.swing?.letGo();
    else if (event.type === "pointerup") flip();
  };
  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || !moves) return;
    const push = {
      ArrowLeft: [-0.45, 0],
      ArrowRight: [0.45, 0],
      ArrowUp: [0.02, 0.6],
      ArrowDown: [0.02, -0.5],
      Enter: [0, 0],
    }[event.key];
    if (!push || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    shared.swing?.push(push[0] ?? 0, push[1]);
  };

  const place = placeBadge(look);
  const flat = look.orientation === "landscape";
  const waits = live && !still && state === "waiting";
  const styles = badgeSwingStyles({
    drag: moves,
    flat,
    metal: look.finish === "brushed",
    waits,
  });
  const strap = tokenColor(look.strap);
  // Heights of the stage, but never wider than it: the same badge on a phone.
  const measure = `min(100cqh, ${((0.84 / place.width) * 100).toFixed(2)}cqw)`;
  const size = (share: number) => `calc(${measure} * ${share.toFixed(4)})`;
  const short = Math.min(place.width, place.height);
  const box: CSSProperties = {
    width: size(place.width),
    height: size(place.height),
    borderRadius: size(short * (0.24 * look.badgeRadius + 0.004)),
  };
  /** Shares of the badge's short side, for what is on it. */
  const on = (share: number) => `${(share * 100).toFixed(2)}cqmin`;
  const left = `calc(50% + ${(shift * 50).toFixed(2)}%)`;
  // The slot is a real hole, so the hook shows through it.
  const cut = `radial-gradient(ellipse ${on(0.1)} ${on(0.025)} at 50% ${on(0.085)}, transparent 97%, black)`;

  return (
    <div
      {...others}
      ref={shareRef(root, ref)}
      data-slot="badge-swing"
      data-still={moves ? undefined : ""}
      data-turned={turned ? "" : undefined}
      className={styles.root({ className })}
    >
      <div ref={area} className={styles.stage()}>
        <div data-part="scene" className={styles.scene()}>
          <div aria-hidden="true" className={styles.wall()}>
            <div
              data-part="shadow"
              className={styles.shadow()}
              style={{
                ...box,
                ...(moves
                  ? undefined
                  : {
                      left,
                      top: `calc(${((place.strap + 0.03) * 100).toFixed(2)}cqh + ${size(place.clip + place.height / 2)})`,
                      translate: "-50% -50%",
                    }),
              }}
            />
          </div>
          {moves || waits ? null : (
            <StillStrap
              className={styles.drawing()}
              color={strap}
              metal={look.metal}
              width={size(short * 0.17 * look.strapWidth)}
              height={`${(place.strap * 100).toFixed(2)}cqh`}
              clip={size(place.clip + short * 0.1)}
              left={left}
            />
          )}
          {/* biome-ignore lint/a11y/useSemanticElements: a badge isn't a form fieldset */}
          <div
            data-part="badge"
            role="group"
            aria-label={label}
            aria-describedby={moves ? hint : undefined}
            tabIndex={still || state === "failed" ? undefined : 0}
            className={styles.badge()}
            style={{
              ...box,
              ...(moves || waits
                ? { left: "50%", top: "50%" }
                : {
                    left,
                    top: `calc(${(place.strap * 100).toFixed(2)}cqh + ${size(place.clip)})`,
                    translate: "-50%",
                  }),
            }}
            onKeyDown={keys}
            onPointerDown={(event) => {
              const { target } = event;
              if (!moves || event.button !== 0) return;
              if (target instanceof Element && target.closest(own)) return;
              press.current = {
                id: event.pointerId,
                x: event.clientX,
                y: event.clientY,
                moved: false,
              };
            }}
            onPointerMove={(event) => {
              const at = press.current;
              if (at?.id !== event.pointerId) return;
              if (!at.moved) {
                const [dx, dy] = [event.clientX - at.x, event.clientY - at.y];
                if (Math.hypot(dx, dy) < slop) return;
                // A finger going up or down is scrolling the page.
                if (event.pointerType === "touch" && Math.abs(dy) > Math.abs(dx)) {
                  press.current = undefined;
                  return;
                }
                at.moved = true;
                event.currentTarget.setPointerCapture?.(event.pointerId);
                shared.swing?.grab(...local(event));
              }
              shared.swing?.drag(...local(event));
            }}
            onPointerUp={letGo}
            onPointerCancel={letGo}
            onDragStart={(event) => event.preventDefault()}
          >
            <div
              className={styles.side()}
              aria-hidden={turned || undefined}
              inert={turned}
              style={{ transform: "translateZ(0.5px)" }}
            >
              <div className={styles.front()} style={{ mask: cut }}>
                <div
                  className={styles.art()}
                  style={{
                    background: strap,
                    ...(flat
                      ? { width: `${artShare.landscape * 100}%` }
                      : { height: `${artShare.portrait * 100}%` }),
                  }}
                >
                  {photo ? (
                    <img src={photo} alt="" draggable={false} className={styles.photo()} />
                  ) : (
                    <Art
                      pattern="sikku"
                      className={styles.kolam({
                        className: flat
                          ? "top-1/2 left-1/2 w-[96%] -translate-x-1/2 -translate-y-1/2"
                          : "bottom-[3%] left-1/2 h-[80%] -translate-x-1/2",
                      })}
                    />
                  )}
                </div>
                <div
                  className={styles.words()}
                  style={{
                    padding: flat
                      ? `${on(0.2)} ${on(0.08)} ${on(0.08)}`
                      : `${on(0.07)} ${on(0.08)} ${on(0.08)}`,
                    gap: on(0.025),
                  }}
                >
                  {occasion ? (
                    <p className={styles.event()} style={{ fontSize: on(0.062) }}>
                      <bdi>{occasion}</bdi>
                    </p>
                  ) : null}
                  <p className={styles.name()} style={{ fontSize: on(0.135) }}>
                    <bdi>{name}</bdi>
                  </p>
                  {title ? (
                    <p className={styles.title()} style={{ fontSize: on(0.07) }}>
                      <bdi>{title}</bdi>
                    </p>
                  ) : null}
                  <div aria-hidden="true" className={styles.dots()} style={{ gap: on(0.035) }}>
                    {[0, 1, 2, 3, 4].map((dot) => (
                      <span
                        key={dot}
                        className="rounded-full"
                        style={{ background: strap, width: on(0.022), height: on(0.022) }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div
              className={styles.side()}
              aria-hidden={!turned || undefined}
              inert={!turned}
              style={{ transform: "rotateY(180deg) translateZ(0.5px)" }}
            >
              <div className={styles.back()} style={{ mask: cut }}>
                {typeof back === "string" && back ? (
                  <p
                    dir="auto"
                    className="text-balance text-center font-medium leading-snug"
                    style={{ fontSize: on(0.09), padding: on(0.1) }}
                  >
                    {back}
                  </p>
                ) : (
                  back || (
                    <div
                      className="flex flex-col items-center"
                      style={{ gap: on(0.06), color: strap }}
                    >
                      <Art pattern="lotus" className="w-[62cqmin]" />
                      {occasion ? (
                        <p className="font-medium text-foreground" style={{ fontSize: on(0.07) }}>
                          {occasion}
                        </p>
                      ) : null}
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
        <div ref={layer} data-part="canvas" data-state={state} className={styles.canvas()} />
      </div>
      <p id={hint} hidden>
        Push it with the arrow keys, or press Enter for a swing.
      </p>
      <div className={styles.controls()}>
        {still || state === "failed" || look.breeze === 0 ? null : (
          <Button
            variant="outline"
            size="icon"
            aria-label={paused ? "Play" : "Pause"}
            onClick={() => setPaused(!paused)}
          >
            <Icon name={paused ? "play" : "pause"} fill="currentColor" />
          </Button>
        )}
        <Button variant="outline" onClick={flip}>
          Turn over
        </Button>
      </div>
    </div>
  );
}

/** The strap and the clip as a flat drawing, for a badge that hangs still. */
function StillStrap({
  color,
  metal,
  width,
  height,
  clip,
  left,
  className,
}: {
  color: string;
  metal: NonNullable<BadgeSwingProps["metal"]>;
  width: string;
  height: string;
  clip: string;
  left: string;
  className: string;
}) {
  const dark = "color-mix(in oklab, var(--foreground) 55%, var(--surface))";
  const steel = {
    silver: "color-mix(in oklab, var(--foreground) 32%, var(--surface))",
    graphite: dark,
    brass: "color-mix(in oklab, var(--chart-4, var(--accent)) 72%, var(--foreground))",
  }[metal];
  return (
    <>
      <span
        aria-hidden="true"
        className={className}
        style={{ left, width, height, background: color, translate: "-50%" }}
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 24 40"
        preserveAspectRatio="xMidYMin meet"
        className={`${className} z-10`}
        style={{ left, top: height, height: clip, color: steel, translate: "-50%" }}
      >
        <rect x="1" y="0" width="22" height="7" rx="1.5" fill="currentColor" />
        <circle cx="12" cy="11" r="3.4" fill="none" stroke="currentColor" strokeWidth="2" />
        <path
          d="M12 14v4M8.5 21a3.5 3.5 0 0 1 7 0v12a3.5 3.5 0 0 1-7 0z"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
        />
      </svg>
    </>
  );
}
