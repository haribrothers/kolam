"use client";

import {
  type CSSProperties,
  type FocusEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { quietOpacity, useBackground } from "../../lib/background/background";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { glowCardHomes, glowCardPresets } from "./presets";
import {
  type GlowCardDots,
  type GlowCardLook,
  type GlowCardProps,
  glowCardDefaults,
  glowCardStyles,
  glowIntensity,
  pulliStill,
  pulliWays,
} from "./styles";

/** The least and the most of each number that isn't a share from 0 to 1. */
const glowCardLimits: Readonly<Record<string, readonly [number, number]>> = {
  glowSize: [30, 90],
  intensity: [glowIntensity.min, glowIntensity.max],
  dotSize: [1, 6],
  dotGap: [4, 20],
  spreadTime: [0.2, 3],
};

/** The card needs no marks on its text: the dots look for it themselves. */
const noZone = {
  quietZone: "off",
  quietPadding: 0,
  quietFeather: 0,
  quietShape: "box",
} as const;
const middle = [0.5, 0.5] as const;

/** The pulli dots, whose drawing is fetched when they first open. */
function PulliDots({
  card,
  look: { glow, ...look },
  open,
  at,
  running,
  still,
}: {
  card: RefObject<HTMLDivElement | null>;
  look: GlowCardLook;
  open: boolean;
  at: GlowCardDots["at"];
  running: boolean;
  still: boolean;
}) {
  const layer = useRef<HTMLDivElement | null>(null);
  const styles = glowCardStyles();
  const { canvas, failed } = useBackground<GlowCardDots>(
    card,
    () => import("./glow-card.engine").then((engine) => engine.createPulli),
    { settings: { ...look, ...pulliWays, lamp: glow, open, at }, quiet: noZone, running, still },
  );
  const [keep, setKeep] = useState(0);
  const colors = [look.color1, look.color2, look.color3].map(tokenColor).join(";");
  // Without WebGL2 the whole sheet of dots is as faint as the text needs.
  useEffect(() => {
    if (failed && card.current && layer.current)
      setKeep(quietOpacity(card.current, layer.current, colors.split(";")));
  }, [failed, card, colors]);
  return (
    <div
      ref={layer}
      aria-hidden="true"
      data-pulli={open ? "open" : "closed"}
      className={styles.layer()}
      style={failed ? { opacity: open ? keep : 0 } : undefined}
    >
      {failed ? (
        <div data-fallback="" className={styles.canvas()} style={pulliStill({ glow, ...look })} />
      ) : (
        <canvas ref={canvas} className={styles.canvas()} />
      )}
    </div>
  );
}

/**
 * A card with a soft glow, in the accent by default, that follows the pointer. The glow also
 * shows, centred, while focus is inside the card. On touch screens and with reduced motion it
 * stays centred and still. With `light="pulli"` tiny dots open over the card in a wave instead, on
 * hover, on keyboard focus or on a click, and twinkle behind its text, which stays readable. They
 * are drawn with WebGL2, load when they first open and are gone again when they have closed; with
 * reduced motion they show at once and hold still.
 */
export function GlowCard(props: GlowCardProps) {
  const asked: Omit<GlowCardProps, "preset"> = withPreset<GlowCardProps>(props, glowCardPresets);
  // What is left open comes from the preset made for the light.
  const { look, others } = splitLook(
    withPreset<GlowCardProps>(
      { ...asked, preset: glowCardHomes[asked.light ?? "soft"] },
      glowCardPresets,
    ),
    glowCardDefaults as GlowCardLook,
    glowCardLimits,
  );
  const {
    className,
    style,
    children,
    onPointerEnter,
    onPointerLeave,
    onPointerMove,
    onClick,
    onFocus,
    onBlur,
    ref,
    ...rest
  } = others;
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const onScreen = useOnScreen(own);
  const pulli = look.light === "pulli";
  const [lit, setLit] = useState<{ open: boolean; at: GlowCardDots["at"] }>({
    open: false,
    at: middle,
  });
  const open = pulli && (look.trigger === "always" || lit.open);
  const [there, setThere] = useState(false);
  if (open && !there) setThere(true);
  // The dots stay until they have closed, and a little longer in case the pointer comes back.
  useEffect(() => {
    if (open) return;
    const gone = setTimeout(() => setThere(false), look.spreadTime * 1000 + 2000);
    return () => clearTimeout(gone);
  }, [open, look.spreadTime]);

  const light = (on: boolean, event?: MouseEvent<HTMLDivElement>) => {
    const box = own.current?.getBoundingClientRect();
    const at =
      event && box && look.from === "pointer" && box.width > 0
        ? ([
            (event.clientX - box.left) / box.width,
            (event.clientY - box.top) / box.height,
          ] as const)
        : middle;
    setLit((now) => (now.open === on ? now : { open: on, at }));
  };
  const place = (x: string | null, y: string | null) => {
    const card = own.current;
    if (!card) return;
    if (x === null || y === null) {
      card.style.removeProperty("--k-x");
      card.style.removeProperty("--k-y");
      return;
    }
    card.style.setProperty("--k-x", x);
    card.style.setProperty("--k-y", y);
  };
  const follow = (event: PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(event);
    if (pulli) return;
    if (still || event.pointerType === "touch") return place(null, null);
    const box = event.currentTarget.getBoundingClientRect();
    place(`${event.clientX - box.left}px`, `${event.clientY - box.top}px`);
  };
  /** A finger has no hover, so a tap opens the dots and the next one closes them. */
  const touched = useRef(false);
  const hovers = pulli && look.trigger === "hover";
  const focused = () => own.current?.querySelector(":focus-visible") !== null;
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the pointer only moves the decorative light
    // biome-ignore lint/a11y/useKeyWithClickEvents: keyboard focus opens the light too
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="glow-card"
      data-light={pulli ? "pulli" : undefined}
      data-still={still ? "" : undefined}
      className={glowCardStyles({ light: look.light }).root({ className })}
      style={
        {
          "--k-glow": `color-mix(in oklab, ${tokenColor(look.glow)} ${Math.round(look.intensity * 100)}%, transparent)`,
          "--k-glow-size": `${look.glowSize}%`,
          ...style,
        } as CSSProperties
      }
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        touched.current = event.pointerType === "touch";
        if (hovers && !touched.current) light(true, event);
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        if (hovers && event.pointerType !== "touch" && !focused()) light(false, event);
      }}
      onPointerMove={follow}
      onClick={(event) => {
        onClick?.(event);
        if (pulli && (look.trigger === "click" || (hovers && touched.current)))
          light(!lit.open, event);
      }}
      onFocus={(event) => {
        onFocus?.(event);
        // Focus from the keyboard brings the glow back to the middle.
        place(null, null);
        if (pulli && event.target.matches(":focus-visible")) light(true);
      }}
      onBlur={(event: FocusEvent<HTMLDivElement>) => {
        onBlur?.(event);
        const inside = event.currentTarget.contains(event.relatedTarget);
        if (pulli && !inside && !(hovers && event.currentTarget.matches(":hover"))) light(false);
      }}
    >
      {there && pulli ? (
        <PulliDots
          card={own}
          look={look}
          open={open}
          at={lit.at}
          running={onScreen}
          still={still}
        />
      ) : null}
      {children}
    </div>
  );
}
