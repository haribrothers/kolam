"use client";

import {
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { tokenMs } from "../../system/spring-curve";
import { createTilt, poseTowards, showcasePose, type Tilt, tiltTransform } from "../../system/tilt";
import { Button } from "../button";
import { Card } from "../card";
import { Icon } from "../icon";
import { tiltCardPresets } from "./presets";
import { type TiltCardProps, type TiltLayerProps, tiltCardStyles } from "./styles";

/** The angle it settles at while it has keyboard focus, in degrees. */
const showcaseAngle = 4;
const keep = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, Number.isFinite(value) ? value : least));

/**
 * A card that turns to face the pointer in 3D and rises a little, with a white light that follows
 * it. It keeps its place on the page, so nothing beside it moves. With keyboard focus, on it or
 * inside it, it settles at a fixed 4°. On touch and with reduced motion it lies flat. With `back`
 * a button and Enter turn it over.
 */
export function TiltCard(props: TiltCardProps) {
  const {
    maxTilt = 8,
    lift = 24,
    axis = "both",
    glare = 0.15,
    glareSize = 65,
    back,
    turnLabel = "Turn over",
    onTurn,
    padding,
    href,
    "aria-label": label,
    className,
    style,
    children,
    onPointerMove,
    onPointerLeave,
    onFocus,
    onBlur,
    ref,
    ...rest
  } = withPreset<TiltCardProps>(props, tiltCardPresets);
  const own = useRef<HTMLDivElement | null>(null);
  const plane = useRef<HTMLDivElement | null>(null);
  const tilt = useRef<Tilt | null>(null);
  const still = useStill(own);
  const [turned, setTurned] = useState(false);
  const [named, setNamed] = useState<string>();
  const moved = useRef(false);
  const showsBack = back !== undefined && turned;
  const most = keep(maxTilt, 0, 20);
  // Left at their defaults they come from the tokens, so a project can change them in one place.
  const angle = most === 8 ? "var(--tilt-max, 8deg)" : `${most}deg`;
  const rise = lift === 24 ? "var(--depth-lift, 24px)" : `${keep(lift, 0, 80)}px`;
  const latest = useRef({ angle, rise });
  latest.current = { angle, rise };

  useEffect(() => {
    if (still) return;
    const [root, card] = [own.current, plane.current];
    if (!root || !card) return;
    tilt.current = createTilt((pose) => {
      const resting = pose.on < 0.001;
      const now = latest.current;
      root.toggleAttribute("data-moving", !resting);
      card.style.transform = resting
        ? ""
        : `translateZ(calc(${pose.on.toFixed(4)} * ${now.rise})) ${tiltTransform(pose, now.angle)}`;
      for (const [name, value] of [
        ["--tilt-x", pose.x.toFixed(4)],
        ["--tilt-y", pose.y.toFixed(4)],
        ["--tilt-lx", `${(pose.lx * 100).toFixed(2)}%`],
        ["--tilt-ly", `${(pose.ly * 100).toFixed(2)}%`],
        ["--tilt-on", pose.on.toFixed(4)],
      ] as const)
        root.style.setProperty(name, value);
    });
    return () => {
      tilt.current?.stop();
      tilt.current = null;
      card.style.transform = "";
      root.removeAttribute("data-moving");
      for (const name of ["--tilt-x", "--tilt-y", "--tilt-on"]) root.style.removeProperty(name);
    };
  }, [still]);

  // Its title names it, as it names a linked card.
  useLayoutEffect(() => {
    setNamed(own.current?.querySelector("[data-slot=card-title]")?.id || undefined);
  }, []);

  // The button that was pressed is on the side that has turned away, so focus goes to its twin.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    own.current
      ?.querySelector<HTMLElement>("[data-face]:not([inert]) [data-turn-over]")
      ?.focus({ preventScroll: true });
  });

  const settle = () => tilt.current?.rest(tokenMs(own.current, "--duration-slow", 320));
  const showcase = () => tilt.current?.aim(showcasePose(most ? showcaseAngle / most : 0));
  const focused = () => own.current?.querySelector(":focus-visible");
  const follow = (event: PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(event);
    if (event.pointerType === "touch") return;
    const box = event.currentTarget.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const pose = poseTowards(
      (event.clientX - box.left) / box.width,
      (event.clientY - box.top) / box.height,
    );
    if (axis === "sideways") pose.y = 0;
    if (axis === "upright") pose.x = 0;
    tilt.current?.aim(pose);
  };
  const turn = () => {
    setTurned(!turned);
    onTurn?.(!turned);
  };
  const keyed = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Enter" || event.target !== event.currentTarget || back === undefined) return;
    event.preventDefault();
    turn();
  };
  const side = (which: "front" | "back", content: TiltCardProps["children"]) => {
    const shown = (which === "back") === showsBack;
    const styles = tiltCardStyles({ still, side: which, shown });
    const linked = href !== undefined && which === "front";
    return (
      <Card
        padding={padding}
        href={linked ? href : undefined}
        // A linked card's link takes the focus; any other card takes it itself, to show itself off.
        tabIndex={linked ? undefined : 0}
        role={linked ? undefined : "group"}
        aria-label={linked ? undefined : label}
        aria-labelledby={linked || label ? undefined : named}
        data-face={which}
        inert={!shown}
        onKeyDown={keyed}
        className={styles.face()}
      >
        {content}
        {back === undefined ? null : (
          <Button
            variant="outline"
            size="sm"
            data-turn-over=""
            onClick={() => {
              moved.current = true;
              turn();
            }}
            className={styles.over()}
          >
            <Icon name="refresh" />
            {turnLabel}
          </Button>
        )}
        <span aria-hidden="true" data-glare="" className={styles.glare()} />
      </Card>
    );
  };
  const styles = tiltCardStyles({ still, side: "back", shown: showsBack });
  const light = keep(glare, 0, 0.35);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the pointer only tilts it; the card inside takes focus and keys
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="tilt-card"
      data-still={still ? "" : undefined}
      data-turned={showsBack ? "" : undefined}
      className={styles.root({ className })}
      style={
        {
          "--tilt-glare": `${(light * 100).toFixed(1)}%`,
          "--tilt-shade": `${(light * 60).toFixed(1)}%`,
          "--tilt-glare-size": `${keep(glareSize, 20, 100)}%`,
          "--tilt-angle": angle,
          ...style,
        } as CSSProperties
      }
      onPointerMove={follow}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        if (focused()) showcase();
        else settle();
      }}
      onFocus={(event: FocusEvent<HTMLDivElement>) => {
        onFocus?.(event);
        if (event.target.matches(":focus-visible")) showcase();
      }}
      onBlur={(event: FocusEvent<HTMLDivElement>) => {
        onBlur?.(event);
        if (!event.currentTarget.contains(event.relatedTarget)) settle();
      }}
    >
      <div ref={plane} className={styles.tilt()}>
        <div className={styles.turn()}>
          {side("front", children)}
          {back === undefined ? null : side("back", back)}
        </div>
      </div>
      {back === undefined ? null : (
        <span aria-live="polite" className={styles.status()}>
          {turned ? "Showing the back" : ""}
        </span>
      )}
    </div>
  );
}

/**
 * Content that floats `depth` px above a `TiltCard`: it shifts further than what lies under it as
 * the card tilts, and comes a little nearer.
 */
export function TiltLayer({ depth = 40, className, style, ...props }: TiltLayerProps) {
  const high = keep(depth, 0, 120);
  // A point this far above a card that turns by an angle moves by its sine. Drawn that way, it
  // floats in every look, also where the card's blur or its corners would flatten real 3D.
  const shift = (axis: "x" | "y") =>
    `calc(var(--tilt-${axis}, 0) * sin(var(--tilt-angle, 8deg)) * ${high}px)`;
  return (
    <div
      data-slot="tilt-layer"
      {...props}
      className={tiltCardStyles().layer({ className })}
      style={
        {
          "--tilt-layer-place": `translate(${shift("x")}, ${shift("y")}) scale(calc(1 + var(--tilt-on, 0) * ${(high / 1000).toFixed(3)}))`,
          ...style,
        } as CSSProperties
      }
    />
  );
}
