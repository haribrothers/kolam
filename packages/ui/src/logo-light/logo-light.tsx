"use client";

import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { tokenColor } from "../../system/color";
import { useOnScreen, useStill } from "../../system/effect";
import { useEntrance, useHeld } from "../../system/entrance";
import { useCoarsePointer } from "../../system/pointer-canvas";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { logoLightPresets } from "./presets";
import {
  type LogoLightLook,
  type LogoLightProps,
  logoLightDefaults,
  logoLightLimits,
  logoLightStyles,
} from "./styles";

type Running = import("./logo-light.engine").Running;
type LightStyle = import("./logo-light.engine").LightStyle;

/** Each style that draws on a canvas, fetched when it is first shown. */
const drawings = {
  glow: () => import("./logo-light-glow.engine").then((engine) => engine.createGlow),
  spark: () => import("./logo-light-spark.engine").then((engine) => engine.createSpark),
  liquid: () => import("./logo-light-liquid.engine").then((engine) => engine.createLiquid),
  jelly: () => import("./logo-light-jelly.engine").then((engine) => engine.createJelly),
};
const starter = () => import("./logo-light.engine").then((engine) => engine.runLight);

const partOf = (root: HTMLElement, name: string) =>
  root.querySelector<HTMLElement>(`[data-part="${name}"]`);

/** The light on a finished logo, and how it comes on. It is made anew for each style and logo. */
function Light({
  look,
  run,
  running,
  words,
  art,
  onReady,
  onFail,
}: {
  look: LogoLightLook;
  run: number;
  running: boolean;
  words: boolean;
  art: ReactNode;
  onReady: () => void;
  onFail: () => void;
}) {
  const place = useRef<HTMLSpanElement | null>(null);
  const engine = useRef<Running | null>(null);
  const latest = useRef({ look, running, run, onReady, onFail });
  latest.current = { look, running, run, onReady, onFail };
  const [ready, setReady] = useState(false);
  const { style } = look;
  const styles = logoLightStyles({ words });
  const waiting = run === 0;

  useEffect(() => {
    const root = place.current?.parentElement;
    if (!root) return;
    let stopped = false;
    const fail = () => {
      if (!stopped) latest.current.onFail();
    };
    const begin = () => {
      if (stopped) return;
      setReady(true);
      latest.current.onReady();
    };
    const canvas = root.querySelector<HTMLCanvasElement>('[data-part="canvas"]');
    canvas?.addEventListener("webglcontextlost", fail);
    const make = async (): Promise<LightStyle | undefined> => {
      if (style === "trace") {
        const lines = partOf(root, "lines");
        const { createTraceLight } = await import("./logo-light-trace.engine");
        return lines ? createTraceLight(lines) : undefined;
      }
      if (style === "blur") {
        const logo = partOf(root, "logo");
        const { createBlur } = await import("./logo-light-blur.engine");
        const melted = [...root.querySelectorAll<HTMLElement>('[data-part="melted"]')];
        return logo ? createBlur(logo, melted) : undefined;
      }
      const [{ shapeStyle }, create] = await Promise.all([
        import("./logo-light-shape.engine"),
        drawings[style](),
      ]);
      return canvas && !stopped
        ? shapeStyle(root, canvas, create, { ready: begin, fail })
        : undefined;
    };
    Promise.all([starter(), make()]).then(([start, made]) => {
      if (stopped) return made?.release?.();
      if (!made) return fail();
      engine.current = start(root, made, latest.current.look);
      if (style === "trace" || style === "blur") begin();
    }, fail);
    return () => {
      stopped = true;
      canvas?.removeEventListener("webglcontextlost", fail);
      engine.current?.stop();
      engine.current = null;
    };
  }, [style]);

  const key = JSON.stringify(look);
  useEffect(() => {
    if (key) engine.current?.update(latest.current.look);
  }, [key]);
  useEffect(() => {
    if (ready) engine.current?.run(running);
  }, [ready, running]);

  // Each run plays the entrance once, from when the drawing is ready.
  useLayoutEffect(() => {
    const root = place.current?.parentElement;
    if (!ready || run < 1 || !root || !latest.current.look.intro) return;
    if (style !== "trace") return engine.current?.play();
    let end = () => {};
    let live = true;
    import("./logo-light-trace.engine").then(({ drawOn }) => {
      if (live) end = drawOn(root, latest.current.look.speed, () => engine.current?.refresh());
    });
    return () => {
      live = false;
      end();
    };
  }, [ready, run, style]);

  return (
    <span ref={place} aria-hidden="true" data-part="light" className="contents">
      {style === "trace" ? (
        <span
          data-part="lines"
          className={styles.lines()}
          // Hidden until the pen or the pointer shows them.
          style={{ opacity: 0 }}
        >
          {art}
        </span>
      ) : style === "blur" ? (
        ["outer", "inner"].map((layer) => (
          <span key={layer} className={styles.melted()}>
            <span
              data-part="melted"
              className={styles.logo()}
              // Nothing shows until the pointer comes.
              style={{ opacity: 0 }}
            >
              {art}
            </span>
          </span>
        ))
      ) : (
        <canvas
          data-part="canvas"
          className={styles.canvas()}
          style={waiting ? { opacity: 0 } : { opacity: 1 }}
        />
      )}
    </span>
  );
}

/**
 * A logo, or a few words, that draws itself on when it comes into view and answers the pointer
 * after that. `style` picks how: a pen's line, a neon tube, a live current, poured metal, jelly, or
 * a soft spot. With reduced motion and on a touch screen it is the finished logo. `liquid` and
 * `jelly` need WebGL2, and are drawn as `trace` without it.
 */
export function LogoLight(props: LogoLightProps) {
  const { className, ref, svg, text, label, ...rest } = withPreset<LogoLightProps>(
    props,
    logoLightPresets,
  );
  const { look: asked, others } = splitLook(rest, logoLightDefaults, logoLightLimits);
  const own = useRef<HTMLDivElement | null>(null);
  const still = useStill(own);
  const coarse = useCoarsePointer();
  const onScreen = useOnScreen(own);
  const seen = useOnScreen(own, 0.4);
  const [failed, setFailed] = useState<readonly string[]>([]);
  const [drawn, setDrawn] = useState("");
  const plain = failed.includes(asked.style);
  const look: LogoLightLook = plain ? { ...asked, style: "trace" } : asked;
  const finished = still || coarse || failed.includes("trace");

  // The logo is read again when it is another one, which only what it draws can tell.
  const [mark, setMark] = useState("");
  useEffect(() => {
    setMark((own.current && partOf(own.current, "logo")?.innerHTML) || "");
  });
  const made = `${look.style} ${text ?? ""} ${mark}`;
  const run = useEntrance({
    trigger: "in-view",
    seen,
    still: finished || !look.intro,
    again: `${made} ${look.intro}`,
  });
  useHeld(own, !onScreen);

  const styles = logoLightStyles();
  // These three take the plain logo's place. The others leave it where it is.
  const replaces = look.style === "glow" || look.style === "liquid" || look.style === "jelly";
  const ready = drawn === made;
  // It waits out of sight for its entrance, and until what plays that has loaded.
  const waits = !finished && (run === 0 || (run > 0 && !ready));
  const hidden = waits || (!finished && replaces && ready);
  const word = text ? (
    <span data-part="word" dir="auto" className={styles.word()}>
      <span data-part="foot" className={styles.foot()} />
      {text}
    </span>
  ) : null;
  // The pen draws the letters' outlines, which only a drawing has.
  const outline = (
    <span dir="auto" className={styles.word()}>
      <svg aria-hidden="true" className={styles.letters()}>
        <text y="1">{text}</text>
      </svg>
    </span>
  );

  return (
    <div
      role="img"
      aria-label={label ?? (text || "Logo")}
      {...others}
      ref={shareRef(own, ref)}
      data-slot="logo-light"
      data-logo-style={look.style}
      data-fallback={plain ? "" : undefined}
      data-drawn={ready ? "" : undefined}
      data-still={still ? "" : undefined}
      className={styles.root({ className })}
      style={
        {
          "--logo-ink": tokenColor(look.color),
          "--logo-ink-2": tokenColor(look.color2),
        } as CSSProperties
      }
    >
      <span
        data-part="logo"
        aria-hidden="true"
        className={styles.logo({
          hidden,
          fades: look.style === "spark",
          dims: look.style === "spark" && ready && !finished && !hidden,
        })}
      >
        {word ?? svg}
      </span>
      {finished || !mark ? null : (
        <Light
          key={made}
          look={look}
          run={run}
          running={onScreen}
          words={Boolean(text)}
          art={!text ? svg : look.style === "trace" ? outline : word}
          onReady={() => setDrawn(made)}
          onFail={() => setFailed((list) => [...list, look.style])}
        />
      )}
    </div>
  );
}
