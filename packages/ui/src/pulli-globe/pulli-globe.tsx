"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useStage, watchTheme } from "../../lib/scene-3d/stage";
import { type Facing, turnSurface, useTurn } from "../../lib/scene-3d/turn";
import { TurnButtons } from "../../lib/scene-3d/turn-buttons";
import { tokenColor } from "../../system/color";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { pulliGlobePresets } from "./presets";
import {
  type GlobeLook,
  type GlobeView,
  type PulliGlobePoint,
  type PulliGlobeProps,
  pulliGlobeStyles,
} from "./styles";

const degree = Math.PI / 180;
/** The most points and arcs it draws. */
const [mostPoints, mostArcs] = [40, 30];
/** How far from the middle the viewer stands, in radii. */
const away = 4.2;
/** Radians a second. */
const speeds = { slow: 0.1, normal: 0.28, still: 0 } as const;
/** Arcs a second, as a share of the usual pace. */
const paces = { normal: 1, slow: 0.45, still: 0 } as const;
/** The furthest it tilts, so the poles never pass the middle. */
const steepest = 75 * degree;

/** The way to face that brings a point to the front. */
const facingOf = ({ lat, lng }: PulliGlobePoint): Facing => ({
  yaw: -lng * degree,
  tilt: Math.min(steepest, Math.max(-steepest, lat * degree)),
});
const nameOf = ({ label, id }: PulliGlobePoint) => label ?? id;

/**
 * A globe whose land is drawn in even pulli dots. It turns slowly, arcs rise from point to point
 * one after another, and a drag, the arrow keys and two buttons turn it. A point with a label
 * shows it in a card when it is pointed at or has the focus. Drawn with WebGL2, which is fetched
 * when it is first needed. With reduced motion, without WebGL2 or when its context is lost, a
 * still picture of the same globe stands in for it.
 */
export function PulliGlobe(props: PulliGlobeProps) {
  const {
    points: given = [],
    arcs: joins = [],
    label,
    focus,
    dotSize = 2,
    speed = "slow",
    tilt = 12,
    landOnly = true,
    rim = 0.6,
    farSide = 0.15,
    arcHeight = 0.35,
    arcSpeed = "normal",
    pointShape = "pulli",
    dotColor = "foreground",
    arcColor = "accent",
    className,
    onKeyDown,
    ref,
    ...rest
  } = withPreset<PulliGlobeProps>(props, pulliGlobePresets);
  const root = useRef<HTMLElement | null>(null);
  const stage = useRef<HTMLDivElement | null>(null);
  const picture = useRef<HTMLCanvasElement | null>(null);
  const tag = useRef<HTMLDivElement | null>(null);
  const marks = useRef<(HTMLButtonElement | null)[]>([]);
  const still = useStill(root);
  const points = given.slice(0, mostPoints);
  const arcs = joins.slice(0, mostArcs).flatMap(({ from, to }) => {
    const ends = [from, to].map((id) => points.findIndex((point) => point.id === id));
    const [begin = -1, end = -1] = ends;
    return begin < 0 || end < 0 || begin === end ? [] : [[begin, end] as const];
  });
  const aim = points.findIndex(({ id }) => id === focus);

  const [hovered, setHovered] = useState(-1);
  const [focused, setFocused] = useState(-1);
  /** The point whose card was put away with Escape. */
  const [hushed, setHushed] = useState(-1);
  const wanted = hovered >= 0 ? hovered : focused >= 0 ? focused : aim;
  const active = wanted !== hushed && points[wanted]?.label ? wanted : -1;
  // The card keeps its words while it fades.
  const [last, setLast] = useState(-1);
  if (active >= 0 && active !== last) setLast(active);
  const told = points[active >= 0 ? active : last];

  const look: GlobeLook = {
    points: points.map(({ lng, lat }) => [lng * degree, lat * degree] as const),
    arcs,
    dotSize,
    landOnly,
    rim,
    farSide,
    arcHeight,
    arcPace: paces[arcSpeed],
    shape: pointShape,
    dotColor: tokenColor(dotColor),
    arcColor: tokenColor(arcColor),
  };

  const own = useRef<GlobeView | undefined>(undefined);
  own.current ??= {
    ...(points[aim]
      ? facingOf(points[aim])
      : { yaw: -(points[0]?.lng ?? 78) * degree, tilt: tilt * degree }),
    away,
    active: -1,
    radius: () => 1,
    move: () => false,
  };
  const view = own.current;
  // The arcs need room over the ball.
  view.radius = (width, height) =>
    Math.min(width, height) / 2 / (1.1 + (arcs.length ? arcHeight : 0.2) * 0.62);
  view.active = active;

  const { layer, state, wake } = useStage<GlobeLook, GlobeView>(
    stage,
    () => import("./pulli-globe.engine").then((engine) => engine.default),
    { settings: look, shared: view, on: !still },
  );
  const stands = still || state === "failed";
  const [room, setRoom] = useState({ width: 0, height: 0 });
  const radius = room.width ? view.radius(room.width, room.height) : 0;
  const { turn, pointer, keys, step } = useTurn(
    root,
    {
      perPixel: () => 1 / Math.max(40, radius * 1.27),
      limits: [-steepest, steepest],
      step: Math.PI / 6,
      // It slows under the pointer, and stays where it was asked to look.
      drift: stands || aim >= 0 || focused >= 0 ? 0 : speeds[speed] * (hovered >= 0 ? 0.12 : 1),
      draggable: !stands,
    },
    { start: { yaw: view.yaw, tilt: view.tilt }, wake },
  );

  /** Puts the points' buttons and the card where the points are drawn. */
  const follow = () => {
    const focal = radius * Math.sqrt(away ** 2 - 1);
    for (const [at, way] of look.points.entries()) {
      const node = marks.current[at];
      if (!node && at !== view.active) continue;
      const [lng, lat] = [way[0] + view.yaw, way[1]];
      const deep = Math.cos(lng) * Math.cos(lat);
      const y = Math.sin(lat) * Math.cos(view.tilt) - deep * Math.sin(view.tilt);
      const z = Math.sin(lat) * Math.sin(view.tilt) + deep * Math.cos(view.tilt);
      const each = focal / (away - z);
      const [left, top] = [Math.sin(lng) * Math.cos(lat) * each, -y * each];
      const near = z > 1 / away + 0.06;
      const place = `translate(${(left + radius).toFixed(1)}px,${(top + radius).toFixed(1)}px)`;
      if (node) {
        node.style.transform = place;
        node.style.pointerEvents = near ? "" : "none";
        node.style.zIndex = near ? "1" : "0";
      }
      if (at === view.active && tag.current) {
        tag.current.style.transform = place;
        tag.current.style.visibility = near ? "" : "hidden";
      }
    }
  };
  view.move = (seconds, now) => {
    const moves = turn.move(seconds, now);
    Object.assign(view, { yaw: turn.yaw, tilt: turn.tilt });
    follow();
    return moves;
  };

  /** Turns the still picture at once. */
  const [, redraw] = useState(0);
  const settle = () => {
    if (!stands) return;
    // Its spring runs through in one go.
    for (let at = 0; at < 200 && turn.move(0.05, 0); at++);
    Object.assign(view, { yaw: turn.yaw, tilt: turn.tilt });
    redraw((was) => was + 1);
  };
  const face = (point: PulliGlobePoint | undefined) => {
    if (!point) return;
    turn.to(facingOf(point));
    settle();
  };

  const latest = useRef({ face, settle, points });
  latest.current = { face, settle, points };
  useEffect(() => {
    const { face, points } = latest.current;
    if (aim >= 0) face(points[aim]);
  }, [aim]);
  const tilted = useRef(tilt);
  useEffect(() => {
    if (tilted.current === tilt) return;
    tilted.current = tilt;
    turn.to({ tilt: tilt * degree });
    latest.current.settle();
  }, [tilt, turn]);
  // A point that is pointed at grows, and the globe slows for it.
  useEffect(() => {
    if (active >= -1) wake();
  }, [active, wake]);

  useLayoutEffect(() => {
    const box = stage.current;
    if (!box) return;
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = box;
      setRoom((was) => (was.width === width && was.height === height ? was : { width, height }));
    };
    measure();
    if (typeof ResizeObserver !== "function") return;
    const sizes = new ResizeObserver(measure);
    sizes.observe(box);
    return () => sizes.disconnect();
  }, []);
  useLayoutEffect(follow);

  const drawn = JSON.stringify([look, room, view.active, stands && [view.yaw, view.tilt]]);
  const [theme, setTheme] = useState(0);
  useEffect(() => {
    const box = root.current;
    if (box && stands) return watchTheme(box, () => setTheme((was) => was + 1));
  }, [stands]);
  const sketch = useRef({ look, view });
  sketch.current = { look, view };
  useEffect(() => {
    if (!stands || !drawn || theme < 0) return;
    let stopped = false;
    import("./pulli-globe-still.engine").then(
      ({ default: draw }) => {
        if (!stopped && picture.current)
          draw(picture.current, sketch.current.look, sketch.current.view);
      },
      () => {},
    );
    return () => {
      stopped = true;
    };
  }, [stands, drawn, theme]);

  const styles = pulliGlobeStyles({ live: !stands });
  return (
    <section
      {...rest}
      ref={shareRef(root, ref)}
      aria-label={label}
      data-slot="pulli-globe"
      data-state={stands ? "still" : state}
      data-still={stands ? "" : undefined}
      data-fallback={state === "failed" ? "" : undefined}
      className={styles.root({ className })}
      onKeyDown={(event: KeyboardEvent<HTMLElement>) => {
        onKeyDown?.(event);
        if (event.defaultPrevented) return;
        if (event.key === "Escape" && active >= 0) {
          event.preventDefault();
          setHushed(active);
        } else if (keys(event)) settle();
      }}
    >
      <div ref={stage} className={styles.stage()}>
        <div ref={layer} aria-hidden="true" className={styles.layer()} />
        <div aria-hidden="true" className={styles.still()}>
          <canvas ref={picture} className="size-full" />
        </div>
        {/* biome-ignore lint/a11y/useSemanticElements: a globe with points on it isn't a form fieldset */}
        <div
          role="group"
          aria-label="Globe"
          // biome-ignore lint/a11y/noNoninteractiveTabindex: the arrow keys turn the globe from here
          tabIndex={0}
          {...pointer}
          className={styles.ball({ className: stands ? undefined : turnSurface })}
          style={{ "--globe-size": `${(radius * 2).toFixed(1)}px` } as CSSProperties}
        >
          {points.map((point, at) =>
            point.label ? (
              <button
                key={point.id}
                ref={(node) => {
                  marks.current[at] = node;
                }}
                type="button"
                aria-label={point.note ? `${point.label}, ${point.note}` : point.label}
                className={styles.point()}
                onPointerEnter={(event) => {
                  if (event.pointerType !== "mouse" || turn.held) return;
                  setHovered(at);
                  setHushed(-1);
                }}
                onPointerLeave={() => setHovered((was) => (was === at ? -1 : was))}
                onFocus={(event) => {
                  setFocused(at);
                  setHushed(-1);
                  if (event.currentTarget.matches(":focus-visible")) face(point);
                }}
                onBlur={() => setFocused((was) => (was === at ? -1 : was))}
                onClick={(event) => {
                  // Safari doesn't focus a button that is clicked.
                  event.currentTarget.focus({ preventScroll: true });
                  setHushed(-1);
                  face(point);
                }}
              />
            ) : null,
          )}
          <div ref={tag} aria-hidden="true" className={styles.tag()}>
            {told ? (
              <div className={styles.card({ shown: active >= 0 })}>
                <span className={styles.name()}>{told.label}</span>
                {told.note ? <span className={styles.note()}>{told.note}</span> : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>
      <TurnButtons
        onTurn={(way) => {
          step(way);
          settle();
        }}
      />
      <ul className={styles.list()}>
        {points.map((point) => (
          <li key={point.id}>{point.note ? `${nameOf(point)}, ${point.note}` : nameOf(point)}</li>
        ))}
        {arcs.map(([from, to], at) => {
          const [begin, end] = [points[from], points[to]];
          return begin && end ? (
            // Two arcs may join the same points.
            <li key={`${at} ${begin.id} ${end.id}`}>{`${nameOf(begin)} to ${nameOf(end)}`}</li>
          ) : null;
        })}
      </ul>
    </section>
  );
}
