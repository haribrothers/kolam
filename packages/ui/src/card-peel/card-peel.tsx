"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { readSpringToken, springCurve } from "../../system/spring-curve";
import { Card } from "../card";
import { cardPeelPresets } from "./presets";
import { type CardPeelProps, cardPeelStyles } from "./styles";

/** The corner's length in strips, and how many of them roll. The rest lies straight, in one piece. */
const [strips, rolled] = [13, 7];

const mixed = (token: string, share: number) =>
  `color-mix(in oklab, var(--${token}) ${Math.round(share)}%, transparent)`;

/**
 * The light on the roll as one gradient from the fold to the corner's tip, which every strip shows
 * its own part of, so the strips join without a step. The face darkens as it turns away. The back
 * comes up out of the dark, takes a pale band along the bend, and falls into shade toward its tip.
 */
const rollLight = (curl: number, side: "face" | "back") => {
  const stops = Array.from({ length: strips * 2 + 1 }, (_, half) => {
    const step = half / 2;
    const turned = curl * Math.min(1, step / rolled);
    const past = Math.max(0, step - rolled) / (strips - rolled);
    const pale = Math.exp(-(((turned - 128) / 17) ** 2)) * (1 - past);
    const dark =
      side === "face"
        ? 34 * Math.sin((Math.min(90, turned) * Math.PI) / 180) ** 2
        : 7 + 40 * Math.exp(-(((turned - 86) / 20) ** 2)) + 17 * past;
    const light =
      side === "back" && pale > 0.3
        ? mixed("media-foreground", pale * 46)
        : mixed("media-ground", dark * (1 - pale));
    return `${light} ${(50 + (50 * step) / strips).toFixed(1)}%`;
  });
  return `linear-gradient(135deg, ${stops.join(", ")})`;
};

/** One strip of the corner, hinged on the one before it, so together they roll. */
function Strip({ at, curl, lights }: { at: number; curl: number; lights: [string, string] }) {
  if (at > rolled) return null;
  const units = at < rolled ? 1 : strips - rolled;
  const styles = cardPeelStyles();
  const tip: CSSProperties = {
    bottom: `calc(var(--k-strip) * ${-(strips - at - units)} - 1px)`,
    transform: "translateX(-100%) rotate(45deg)",
  };
  return (
    <div
      className={styles.strip()}
      style={{
        top: at ? "100%" : 0,
        height: `calc(var(--k-strip) * ${units})`,
        transform: `rotateX(calc(var(--k-bend) * ${at < rolled ? curl / rolled : 0}deg))`,
      }}
    >
      <div className={styles.face()} style={{ backfaceVisibility: "hidden" }}>
        <div
          className={`${styles.tip()} ${styles.rim()}`}
          style={{ ...tip, backgroundColor: "var(--card-bg, var(--surface))" }}
        >
          <div className={styles.shade()} style={{ backgroundImage: lights[0] }} />
        </div>
      </div>
      <div
        className={styles.face()}
        style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
      >
        <div className={styles.tip()} style={{ ...tip, backgroundColor: "var(--muted)" }}>
          <div className={styles.shade()} style={{ backgroundImage: lights[1] }} />
        </div>
      </div>
      <Strip at={at + 1} curl={curl} lights={lights} />
    </div>
  );
}

/** Whether something is peeled: near it for now, or kept so by its button or a tap. */
function usePeel() {
  const [kept, setKept] = useState(false);
  const [near, setNear] = useState({ pointer: false, focus: false });
  return {
    kept,
    peeled: kept || near.pointer || near.focus,
    pointer: (on: boolean) =>
      setNear((now) => (now.pointer === on ? now : { ...now, pointer: on })),
    focus: (on: boolean) => setNear((now) => (now.focus === on ? now : { ...now, focus: on })),
    toggle() {
      setKept(!kept);
      // Put back by hand, it lies flat until the pointer or focus comes again.
      if (kept) setNear({ pointer: false, focus: false });
    },
  };
}

/** The share of the way a corner lifts before it rolls, and how long it takes to, in ms. */
const [lift, liftTime] = [0.2, 190];

/**
 * The spring as a CSS easing, so a peel that is turned round half way carries on from there. On its
 * way up a corner first lifts a little, as if a finger got under it, and then rolls (`--k-in`).
 */
function usePeelSpring(element: { current: HTMLElement | null }) {
  const [timing, setTiming] = useState<CSSProperties>({});
  useEffect(() => {
    const token = readSpringToken(element.current, "--spring-gentle", [260, 30]);
    const { easing, duration } = springCurve(token);
    const roll = springCurve(token, 0, 0.35);
    const all = roll.duration + liftTime;
    const points = roll.easing.slice(7, -1).split(",").map(Number);
    const rolls = points.map((point, at) => {
      const time = liftTime + (roll.duration * at) / (points.length - 1);
      return `${(lift + point * (1 - lift)).toFixed(3)} ${((time / all) * 100).toFixed(1)}%`;
    });
    setTiming({
      "--k-time": `${duration}ms`,
      "--k-ease": easing,
      "--k-in-time": `${all}ms`,
      "--k-in": `linear(0, ${lift * 0.8} ${((liftTime / all) * 45).toFixed(1)}%, ${rolls.join(", ")})`,
    } as CSSProperties);
  }, [element]);
  return timing;
}

type PartProps = Omit<CardPeelProps, "preset" | "shape">;

function PeelCorner({
  children,
  under,
  corner = "end",
  size = 64,
  curl = 160,
  peelLabel = "Peel",
  className,
  style,
  ref,
  image: _image,
  alt: _alt,
  width: _width,
  grab: _grab,
  finish: _finish,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  onClick,
  ...rest
}: PartProps) {
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const timing = usePeelSpring(own);
  const { kept, peeled, pointer, focus, toggle } = usePeel();
  const touched = useRef(false);
  const id = useId();
  const styles = cardPeelStyles({ corner });
  const reach = Math.min(160, Math.max(32, size));
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: a tap on the card is an extra way to press Peel
    // biome-ignore lint/a11y/useKeyWithClickEvents: the Peel button inside takes the keys
    <div
      ref={shareRef(own, ref)}
      data-slot="card-peel"
      data-peeled={peeled ? "" : undefined}
      data-still={still ? "" : undefined}
      className={styles.root()}
      style={
        {
          ...timing,
          "--k-size": `${reach}px`,
          "--k-strip": `${((reach * Math.SQRT1_2) / strips).toFixed(3)}px`,
        } as CSSProperties
      }
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        touched.current = event.pointerType === "touch";
        if (!touched.current) pointer(true);
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        pointer(false);
      }}
      onFocus={(event) => {
        onFocus?.(event);
        if (event.target.matches(":focus-visible")) focus(true);
      }}
      onBlur={(event) => {
        onBlur?.(event);
        if (!event.currentTarget.contains(event.relatedTarget)) focus(false);
      }}
      onClick={(event) => {
        onClick?.(event);
        const control = (event.target as Element).closest("a, button, input, select, textarea");
        if (touched.current && !control) toggle();
      }}
    >
      <Card {...rest} className={styles.front({ className })} style={style}>
        {children}
      </Card>
      <div aria-hidden="true" className={styles.flap()}>
        <div>
          <div className={styles.fold()} style={{ left: "calc(var(--k-size) / -2)" }}>
            <Strip at={0} curl={curl} lights={[rollLight(curl, "face"), rollLight(curl, "back")]} />
          </div>
        </div>
      </div>
      <button
        type="button"
        data-peel=""
        aria-label={peelLabel}
        aria-pressed={kept}
        aria-controls={id}
        className={styles.button()}
        onClick={(event) => {
          event.stopPropagation();
          toggle();
        }}
      />
      {/* After the button that shows it, so Tab goes on to what is in it. */}
      <div className={styles.under()}>
        <div id={id} inert={!peeled} aria-hidden={!peeled || undefined} className={styles.offer()}>
          {under}
        </div>
        <div aria-hidden="true" className={styles.cast()} />
      </div>
    </div>
  );
}

type Engine = typeof import("./card-peel.engine");
type Side = "left" | "right" | "top" | "bottom";

/** How far a sticker is folded at a side, as the clip of its face and the turn of its back. */
const foldAt = (side: Side, fold: number, width: number, height: number) => {
  const across = side === "left" || side === "right";
  const first = side === "left" || side === "top";
  const long = across ? width : height;
  const line = first ? fold : long - fold;
  // The back lies over the face, a little short, as something that curls does.
  const move = (1.82 * line).toFixed(2);
  const cut = (sides: Partial<Record<Side, string>>) =>
    `inset(${(["top", "right", "bottom", "left"] as const).map((one) => sides[one] ?? "-2rem").join(" ")})`;
  const opposite = { left: "right", right: "left", top: "bottom", bottom: "top" } as const;
  return {
    face: { clipPath: cut({ [side]: `${fold}px` }) },
    back: {
      transformOrigin: "0 0",
      clipPath: cut({ [opposite[side]]: `${long - fold}px` }),
      transform: across
        ? `translate(${move}px, 0px) scale(-0.82, 1)`
        : `translate(0px, ${move}px) scale(1, -0.82)`,
    },
    // From the edge that was lifted to the fold: dark, pale, then the round of the curl.
    shade: `linear-gradient(to ${opposite[side]}, ${mixed("media-ground", 22)} -4px, ${mixed("media-foreground", 26)} ${fold * 0.45}px, ${mixed("media-foreground", 42)} ${fold * 0.8}px, ${mixed("media-ground", 34)} ${fold}px)`,
  };
};
/** The light on a sticker's face, which its place, its swing and the pointer move. */
const finishes: Record<NonNullable<CardPeelProps["finish"]>, string> = {
  gloss: `linear-gradient(105deg, transparent calc(var(--k-light, 30%) - 16%), ${mixed("media-foreground", 62)} var(--k-light, 30%), ${mixed("media-foreground", 10)} calc(var(--k-light, 30%) + 5%), transparent calc(var(--k-light, 30%) + 26%))`,
  matte: `radial-gradient(circle at var(--k-light, 30%) 12%, ${mixed("media-foreground", 26)}, transparent 62%, ${mixed("media-ground", 12)})`,
  foil: `linear-gradient(105deg, transparent calc(var(--k-light, 30%) - 9%), ${mixed("media-foreground", 85)} var(--k-light, 30%), transparent calc(var(--k-light, 30%) + 9%)), repeating-linear-gradient(115deg, ${mixed("chart-1", 46)} calc(var(--k-light, 30%) * 2), ${mixed("chart-4", 46)} calc(var(--k-light, 30%) * 2 + 18%), ${mixed("chart-2", 46)} calc(var(--k-light, 30%) * 2 + 36%), ${mixed("chart-5", 46)} calc(var(--k-light, 30%) * 2 + 54%), ${mixed("chart-1", 46)} calc(var(--k-light, 30%) * 2 + 72%))`,
};

function PeelSticker({
  image = "",
  alt = "",
  width = 200,
  size = 64,
  grab = false,
  finish = "gloss",
  peelLabel,
  under,
  children: _children,
  corner: _corner,
  curl: _curl,
  className,
  ref,
  padding: _padding,
  variant: _variant,
  selected: _selected,
  ...rest
}: PartProps) {
  const own = useRef<HTMLDivElement | null>(null);
  const sticker = useRef<HTMLButtonElement | null>(null);
  const hand = useRef<ReturnType<Engine["createHand"]> | undefined>(undefined);
  const still = useStill(own);
  const timing = usePeelSpring(own);
  const { kept, peeled, pointer, focus, toggle } = usePeel();
  const [cut, setCut] = useState<{ mask: string; ratio: number }>();
  const [side, setSide] = useState<Side>("right");
  const [held, setHeld] = useState(false);
  const dragged = useRef(false);
  const styles = cardPeelStyles();

  // The outline is drawn once for each image: the image's own shape, a little larger.
  useEffect(() => {
    let stopped = false;
    import("./card-peel.engine").then(async ({ cutOut, createHand }) => {
      const made = await cutOut(image, width);
      if (stopped) return;
      setCut(made);
      const [box, one] = [own.current, sticker.current];
      if (grab && box && one) hand.current = createHand(box, one, still);
    });
    return () => {
      stopped = true;
      hand.current?.stop();
      hand.current = undefined;
    };
  }, [image, width, grab, still]);

  const height = width * (cut?.ratio ?? 1);
  // While it is held only its edge stays curled; the rest hangs free.
  const fold = held ? size * 0.4 : peeled ? size : 0;
  const { face, back, shade } = foldAt(side, fold, width, height);
  const masked: CSSProperties = cut
    ? { maskImage: cut.mask, maskSize: "100% 100%", maskRepeat: "no-repeat" }
    : {};
  /** The side nearest to a point, unless it is peeled already. */
  const sideAt = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const [x, y] = [
      (event.clientX - box.left) / Math.max(1, box.width) - 0.5,
      (event.clientY - box.top) / Math.max(1, box.height) - 0.5,
    ];
    setSide(Math.abs(x) > Math.abs(y) ? (x < 0 ? "left" : "right") : y < 0 ? "top" : "bottom");
  };
  const keyed = (event: KeyboardEvent<HTMLButtonElement>) => {
    const step = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[event.key];
    if (!step || !grab) return;
    event.preventDefault();
    const by = event.shiftKey ? 48 : 16;
    hand.current?.nudge((step[0] ?? 0) * by, (step[1] ?? 0) * by);
  };

  return (
    <div
      {...rest}
      ref={shareRef(own, ref)}
      data-slot="card-peel"
      data-shape="sticker"
      data-peeled={peeled ? "" : undefined}
      data-still={still ? "" : undefined}
      className={styles.box({ className: [grab ? "min-h-80 w-full" : "w-fit", className] })}
      style={{ ...timing, ...rest.style }}
    >
      {under ? (
        <div
          inert={!peeled && !grab}
          aria-hidden={(!peeled && !grab) || undefined}
          className="absolute inset-0 -z-1 grid place-items-center text-muted-foreground text-sm"
        >
          {under}
        </div>
      ) : null}
      <button
        ref={sticker}
        type="button"
        data-peel=""
        data-grab={grab ? "" : undefined}
        data-held={held ? "" : undefined}
        aria-label={peelLabel ?? (alt ? `Peel: ${alt}` : "Peel")}
        aria-pressed={kept}
        aria-keyshortcuts={grab ? "ArrowLeft ArrowRight ArrowUp ArrowDown" : undefined}
        className={styles.sticker()}
        style={{
          width,
          height,
          filter:
            "drop-shadow(0 calc(1px + var(--k-high, 0) * 14px) calc(2px + var(--k-high, 0) * 12px) color-mix(in oklab, var(--media-ground) 30%, transparent))",
        }}
        onPointerEnter={(event) => {
          if (event.pointerType === "touch") return;
          if (!peeled) sideAt(event);
          pointer(true);
        }}
        onPointerLeave={() => {
          if (!held) pointer(false);
        }}
        onFocus={(event) => {
          if (event.currentTarget.matches(":focus-visible")) focus(true);
        }}
        onBlur={() => focus(false)}
        onKeyDown={keyed}
        onPointerDown={(event) => {
          dragged.current = false;
          if (!grab || event.button !== 0 || !hand.current) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          hand.current.take(event.clientX, event.clientY, event.timeStamp);
        }}
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          if (!held && !still)
            event.currentTarget.style.setProperty(
              "--k-light",
              `${(((event.clientX - box.left) / Math.max(1, box.width)) * 110 - 5).toFixed(1)}%`,
            );
          if (!hand.current?.move(event.clientX, event.clientY, event.timeStamp) || held) return;
          dragged.current = true;
          if (!peeled) sideAt(event);
          setHeld(true);
        }}
        onPointerUp={(event) => {
          hand.current?.drop(event.timeStamp);
          setHeld(false);
          if (dragged.current && event.pointerType === "touch") pointer(false);
        }}
        onPointerCancel={(event) => {
          hand.current?.drop(event.timeStamp, true);
          setHeld(false);
        }}
        onDragStart={(event) => event.preventDefault()}
        onClick={() => {
          // Letting go after a pull isn't a press.
          if (!dragged.current) toggle();
          dragged.current = false;
        }}
      >
        <StickerSide className={styles.part()} style={face}>
          <span
            className="absolute inset-0"
            style={{ ...masked, backgroundColor: cut ? "var(--media-foreground)" : undefined }}
          />
          <img src={image} alt="" draggable={false} className={styles.picture()} />
          <span
            className={styles.light()}
            style={{
              ...masked,
              backgroundImage: finishes[finish],
              mixBlendMode: finish === "foil" ? "hard-light" : undefined,
            }}
          />
        </StickerSide>
        {cut ? (
          <span className={styles.over()}>
            <StickerSide className={styles.part()} style={back}>
              <span
                className="absolute inset-0"
                style={{ ...masked, backgroundColor: "var(--muted)" }}
              />
              <span className={styles.light()} style={{ ...masked, backgroundImage: shade }} />
            </StickerSide>
          </span>
        ) : null}
      </button>
    </div>
  );
}

function StickerSide(props: { className: string; style: CSSProperties; children: ReactNode }) {
  return <span {...props} />;
}

/**
 * A card whose corner curls back in 3D on hover and focus to show what lies under it, and stays
 * so once its Peel button is pressed or the card is tapped. `shape="sticker"` cuts a sticker with
 * a pale edge out of an image instead: it peels from the side the pointer comes from, and with
 * `grab` it can be pulled off, swung, thrown and put down anywhere in its box, by hand or with the
 * arrow keys. With reduced motion it is peeled or flat at once.
 */
export function CardPeel(props: CardPeelProps) {
  const { shape = "corner", ...rest } = withPreset<CardPeelProps>(props, cardPeelPresets);
  return shape === "sticker" ? <PeelSticker {...rest} /> : <PeelCorner {...rest} />;
}
