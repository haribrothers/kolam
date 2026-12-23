"use client";

import {
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useStage } from "../../lib/scene-3d/stage";
import { type Turn, useTurn } from "../../lib/scene-3d/turn";
import { useStill } from "../../system/effect";
import { splitLook, withPreset } from "../../system/preset";
import { shareRef } from "../../system/share-ref";
import { Button } from "../button";
import { Icon } from "../icon";
import { Progress } from "../progress";
import { modelStagePresets } from "./presets";
import {
  type ModelLook,
  type ModelStageProps,
  modelDefaults,
  modelLimits,
  modelStageStyles,
} from "./styles";

type ModelShared = import("./model-stage.engine").ModelShared;

const degrees = Math.PI / 180;
/** The least and the most the model can be zoomed. */
const [nearest, farthest] = [2, 0.7];
/** A file larger than this shows how much of it has come. */
const large = 5_000_000;
/** The same for a file that takes this long, in ms, whatever its size. */
const patience = 900;

const inside = (zoom: number) => Math.min(nearest, Math.max(farthest, zoom));

/** The scene of one model. A new `src` starts it anew. */
function Scene({
  host,
  src,
  poster,
  look,
  still,
  paused,
  turn,
  view,
  wake,
  onFail,
}: {
  host: RefObject<HTMLDivElement | null>;
  src: string;
  poster: string | undefined;
  look: ModelLook;
  still: boolean;
  paused: boolean;
  turn: Turn;
  view: ModelShared["view"];
  wake: RefObject<() => void>;
  /** Told whether the model can't be drawn. */
  onFail: (failed: boolean) => void;
}) {
  const [come, setCome] = useState<{ share: number; bytes: number }>({ share: 0, bytes: 0 });
  const [slow, setSlow] = useState(false);
  const shared = useRef<ModelShared>({
    turn,
    view,
    // A step at a time, so a fast file doesn't draw the page for each piece of it.
    progress: (share, bytes) =>
      setCome((was) =>
        was.bytes === bytes && share - was.share < 0.02 && share < 1 ? was : { share, bytes },
      ),
  }).current;
  const {
    layer,
    state,
    wake: draw,
  } = useStage(host, () => import("./model-stage.engine").then((engine) => engine.createModel), {
    settings: { ...look, src, still, paused },
    shared,
    // The poster is the still picture. Without one, the model itself is drawn once.
    on: !(still && poster),
  });
  useEffect(() => {
    wake.current = draw;
  }, [wake, draw]);
  const fetching = state === "waiting" && come.bytes > 0;
  useEffect(() => {
    if (!fetching) return;
    const timer = window.setTimeout(() => setSlow(true), patience);
    return () => window.clearTimeout(timer);
  }, [fetching]);

  const [ready, failed] = [state === "ready", state === "failed"];
  useEffect(() => onFail(failed), [onFail, failed]);
  const styles = modelStageStyles({ ready });
  const percent = Math.round(come.share * 100);
  return (
    <>
      {poster ? <img src={poster} alt="" draggable={false} className={styles.poster()} /> : null}
      {failed && !poster ? (
        <span aria-hidden="true" className={styles.note()}>
          The model can't be shown here.
        </span>
      ) : null}
      <div ref={layer} data-part="canvas" data-state={state} className={styles.canvas()} />
      {fetching && (come.bytes > large || slow) ? (
        <div className={styles.waiting()}>
          <Progress variant="circular" value={percent} aria-label="Loading the model" />
        </div>
      ) : null}
    </>
  );
}

/**
 * A 3D model on a stage. It is framed to fill the stage whatever its size, comes in, floats over
 * a soft shadow of its own and turns slowly. A drag turns it and runs on when it is thrown; the
 * arrow keys and the buttons turn it too, and "Reset view" or a double click brings the first view
 * back. The room it is lit by is drawn in code. With reduced motion, without WebGL2 and when the
 * drawing context is lost it is its poster.
 */
export function ModelStage(props: ModelStageProps) {
  const {
    src,
    alt,
    poster,
    zoom = false,
    className,
    ref,
    ...rest
  } = withPreset<ModelStageProps>(props, modelStagePresets);
  const { look, others } = splitLook(rest, modelDefaults, modelLimits);
  const root = useRef<HTMLDivElement | null>(null);
  const box = useRef<HTMLDivElement | null>(null);
  const still = useStill(root);
  const [failed, setFailed] = useState(false);
  // A poster can't be turned, so what turns the model goes.
  const flat = still || failed;
  const [paused, setPaused] = useState(false);
  const hint = useId();
  const wake = useRef(() => {});
  const view = useRef({ zoom: 1, x: 0, y: 0 }).current;
  const first = look.startAngle * degrees;
  const free = look.drag === "free";
  const plays = look.autoRotate && look.rotateSpeed > 0;

  const { turn, pointer, keys, step } = useTurn(
    root,
    {
      // Half a stage is a little under half a turn, as if the hand were on the model.
      perPixel: () => 2.6 / Math.max(240, box.current?.clientWidth ?? 480),
      limits: free ? [-look.startTilt * degrees, (86 - look.startTilt) * degrees] : [0, 0],
      drift: plays && !paused && !still ? look.rotateSpeed * 0.6 : 0,
      patience: look.rotateDelay,
      draggable: !still,
    },
    { start: { yaw: first, tilt: 0 }, wake: () => wake.current() },
  );
  const was = useRef(first);
  useEffect(() => {
    if (was.current === first) return;
    was.current = first;
    turn.to({ yaw: first, tilt: 0 });
  }, [turn, first]);
  // Turning by itself starts and stops with these, which the scene only hears of when it draws.
  useEffect(() => {
    if (plays && !paused) wake.current();
  }, [plays, paused]);

  const zoomTo = (next: number) => {
    view.zoom = inside(next);
    wake.current();
  };
  const reset = () => {
    turn.to({ yaw: first, tilt: 0 });
    zoomTo(1);
  };

  // React's own wheel listener can't hold back the browser's zoom, so this one is added by hand.
  useEffect(() => {
    const node = box.current;
    if (!node || !zoom || still) {
      view.zoom = 1;
      wake.current();
      return;
    }
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const lines = event.deltaMode === 1 ? 16 : 1;
      view.zoom = inside(view.zoom * Math.exp(-event.deltaY * lines * 0.006));
      wake.current();
    };
    // Two fingers going up or down together would scroll the page away under them.
    const onTouch = (event: TouchEvent) => {
      if (event.touches.length > 1 && event.cancelable) event.preventDefault();
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    node.addEventListener("touchmove", onTouch, { passive: false });
    return () => {
      node.removeEventListener("wheel", onWheel);
      node.removeEventListener("touchmove", onTouch);
    };
  }, [zoom, still, view]);

  /** The fingers on the stage, and how far apart two of them began. */
  const fingers = useRef(new Map<number, { x: number; y: number }>()).current;
  const pinch = useRef<{ apart: number; zoom: number } | undefined>(undefined);
  const apart = () => {
    const [a, b] = [...fingers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const lift = (event: PointerEvent<HTMLDivElement>) => {
    fingers.delete(event.pointerId);
    if (fingers.size < 2) pinch.current = undefined;
    pointer.onPointerUp(event);
  };

  const styles = modelStageStyles({ drag: !flat });
  return (
    <div
      {...others}
      ref={shareRef(root, ref)}
      data-slot="model-stage"
      data-still={still ? "" : undefined}
      data-fallback={failed ? "" : undefined}
      className={styles.root({ className })}
    >
      <div
        ref={box}
        role="img"
        aria-label={alt}
        aria-describedby={flat ? undefined : hint}
        tabIndex={flat ? undefined : 0}
        className={styles.stage()}
        onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
          if (!flat) keys(event);
        }}
        onDoubleClick={still ? undefined : reset}
        {...pointer}
        onPointerDown={(event) => {
          if (event.pointerType === "touch" && zoom) {
            fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
            if (fingers.size === 2) {
              pinch.current = { apart: apart(), zoom: view.zoom };
              // The first finger lets go of the turn: two of them zoom.
              const [pointerId] = fingers.keys();
              pointer.onPointerCancel({
                pointerId,
                timeStamp: event.timeStamp,
                type: "pointercancel",
              } as PointerEvent<HTMLDivElement>);
              return;
            }
          }
          pointer.onPointerDown(event);
        }}
        onPointerMove={(event) => {
          if (fingers.has(event.pointerId)) {
            fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
            if (pinch.current?.apart) {
              zoomTo((pinch.current.zoom * apart()) / pinch.current.apart);
              return;
            }
          }
          if (event.pointerType !== "touch" && look.lean > 0) {
            const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
            view.x = Math.min(1, Math.max(-1, ((event.clientX - left) / width) * 2 - 1));
            view.y = Math.min(1, Math.max(-1, ((event.clientY - top) / height) * 2 - 1));
            wake.current();
          }
          pointer.onPointerMove(event);
        }}
        onPointerUp={lift}
        onPointerCancel={lift}
        onPointerLeave={() => {
          Object.assign(view, { x: 0, y: 0 });
          wake.current();
        }}
      >
        <Scene
          key={src}
          host={root}
          src={src}
          poster={poster}
          look={look}
          still={still}
          paused={paused}
          turn={turn}
          view={view}
          wake={wake}
          onFail={setFailed}
        />
      </div>
      <p id={hint} hidden>
        {free ? "Turn it with the arrow keys." : "Turn it with the left and right arrow keys."}
      </p>
      {flat ? null : (
        // Left and right are sides of the stage, which stay put in right-to-left text.
        <div dir="ltr" className={styles.controls()}>
          <Button variant="outline" size="icon" aria-label="Rotate left" onClick={() => step(-1)}>
            <Icon name="rotate-ccw" />
          </Button>
          {zoom ? (
            <Button
              variant="outline"
              size="icon"
              aria-label="Zoom out"
              onClick={() => zoomTo(view.zoom / 1.25)}
            >
              <Icon name="minus" />
            </Button>
          ) : null}
          {plays ? (
            <Button
              variant="outline"
              size="icon"
              aria-label={paused ? "Play" : "Pause"}
              onClick={() => setPaused(!paused)}
            >
              <Icon name={paused ? "play" : "pause"} fill="currentColor" />
            </Button>
          ) : null}
          <Button variant="outline" onClick={reset}>
            Reset view
          </Button>
          {zoom ? (
            <Button
              variant="outline"
              size="icon"
              aria-label="Zoom in"
              onClick={() => zoomTo(view.zoom * 1.25)}
            >
              <Icon name="plus" />
            </Button>
          ) : null}
          <Button variant="outline" size="icon" aria-label="Rotate right" onClick={() => step(1)}>
            <span aria-hidden="true" className="inline-flex -scale-x-100">
              <Icon name="rotate-ccw" />
            </span>
          </Button>
        </div>
      )}
    </div>
  );
}
