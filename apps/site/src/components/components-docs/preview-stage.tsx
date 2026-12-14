"use client";

import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  isPreviewReady,
  type PreviewState,
  previewMessageVersion,
} from "@/lib/components/preview-messages";
import {
  type PreviewDevice,
  type PreviewLook,
  type PreviewPrimitives,
  type PreviewView,
  type PreviewZoom,
  previewUrl,
} from "@/lib/components/preview-settings";

/** Each framed device's screen, its bezel and corner, as the stage draws it. */
export const deviceFrames = {
  tablet: { name: "Tablet", width: 768, height: 1024, bezel: 14, radius: 32 },
  phone: { name: "Phone", width: 390, height: 844, bezel: 12, radius: 56 },
} as const;

/** How long a new example may take to say it is ready before it is shown anyway. */
const readyTimeout = 8000;

/** The stage's padding round a framed device, and the bar naming it above. */
const devicePadding = 24;
const deviceBar = 40;

/** What the page changes in place in the frame, without a reload. */
export interface StageState {
  theme: string;
  mode: "light" | "dark";
  look: PreviewLook;
  view: PreviewView;
  props: Readonly<Record<string, string | number | boolean>>;
}

interface Frame {
  id: number;
  /** The example and primitives the frame loaded; a change of either loads a new frame. */
  key: string;
  src: string;
}

/** The stage's size, followed as the rail folds or the window resizes. */
function useSize<T extends HTMLElement>() {
  const [element, setElement] = useState<T | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    if (!element) return;
    const measure = () => setSize({ width: element.clientWidth, height: element.clientHeight });
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return [setElement, size] as const;
}

/**
 * The preview stage: an iframe of /preview/<name>, on the desktop at the stage's width or in a
 * tablet or phone frame scaled to fit. It loads once per example and primitives; theme, mode,
 * look, the view and the props reach it by message and apply in place, with no reload. A new
 * example or primitives loads behind the shown frame, which stays, dimmed, with a spinner, until
 * the new one says it is ready.
 */
export function PreviewStage({
  name,
  title,
  example,
  exampleTitle,
  primitives,
  state,
  device,
  zoom,
  onZoom,
  fill = false,
}: {
  name: string;
  title: string;
  example: string;
  exampleTitle: string;
  primitives: PreviewPrimitives;
  state: StageState;
  device: PreviewDevice;
  zoom: PreviewZoom;
  onZoom: (zoom: PreviewZoom) => void;
  /** Fills the height it is given on a phone too, instead of its own 448 px. */
  fill?: boolean;
}) {
  const key = `${example}|${primitives}`;
  const nextId = useRef(1);
  // The first src carries the state at mount, so the route alone renders what the page shows.
  const srcFor = useCallback(
    (current: StageState) =>
      previewUrl(name, {
        example,
        primitives,
        theme: current.theme,
        mode: current.mode,
        look: current.look,
        view: current.view,
        props: current.props,
      }),
    [name, example, primitives],
  );
  const [frames, setFrames] = useState<Frame[]>(() => [{ id: 0, key, src: srcFor(state) }]);
  const elements = useRef(new Map<number, HTMLIFrameElement>());
  const ready = useRef(new Set<number>());
  const seq = useRef(0);
  const latest = useRef(state);
  latest.current = state;

  // A new example or primitives loads a second frame behind the first; a later change replaces
  // that second frame.
  if (frames.at(-1)?.key !== key) {
    const shown = frames[0];
    const next = { id: nextId.current++, key, src: srcFor(state) };
    setFrames(shown && shown.key !== key ? [shown, next] : [next]);
  }
  const pending = frames.length > 1 ? frames[1] : undefined;

  const send = useCallback((id: number) => {
    const target = elements.current.get(id)?.contentWindow;
    if (!target || !ready.current.has(id)) return;
    const current = latest.current;
    const message: PreviewState = {
      type: "kolam:preview-state",
      v: previewMessageVersion,
      seq: ++seq.current,
      ...current,
    };
    target.postMessage(message, window.location.origin);
  }, []);

  // A frame that says it is ready gets the current state, and a waiting one takes the stage.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || !isPreviewReady(event.data)) return;
      for (const [id, element] of elements.current) {
        if (element.contentWindow !== event.source) continue;
        ready.current.add(id);
        send(id);
        setFrames((current) => (current[1]?.id === id ? [current[1]] : current));
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [send]);

  // A frame that leaves the stage is forgotten.
  useEffect(() => {
    const shown = new Set(frames.map((frame) => frame.id));
    for (const id of elements.current.keys()) {
      if (shown.has(id)) continue;
      elements.current.delete(id);
      ready.current.delete(id);
    }
  }, [frames]);

  // A frame that never says so is shown anyway after a while.
  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(
      () => setFrames((current) => (current[1]?.id === pending.id ? [current[1]] : current)),
      readyTimeout,
    );
    return () => clearTimeout(timer);
  }, [pending]);

  // Every change of theme, mode, look, view or props goes to the frames as one whole state.
  const stateKey = JSON.stringify(state);
  useEffect(() => {
    for (const frame of frames) send(frame.id);
  }, [stateKey, send]);

  const [stageRef, size] = useSize<HTMLDivElement>();
  const framed = device === "desktop" ? undefined : deviceFrames[device];
  const outer = framed
    ? { width: framed.width + framed.bezel * 2, height: framed.height + framed.bezel * 2 }
    : undefined;
  const fit = outer
    ? Math.min(
        1,
        Math.max(0.1, (size.width - devicePadding * 2) / outer.width),
        Math.max(0.1, (size.height - deviceBar - devicePadding) / outer.height),
      )
    : 1;
  const scale = framed && zoom === "fit" ? fit : 1;

  return (
    <div
      ref={stageRef}
      data-testid="preview-stage"
      data-device={device}
      className={`relative min-h-0 flex-1 overflow-hidden bg-backdrop-sample ${
        fill ? "" : "max-sm:h-112 max-sm:flex-none"
      }`}
    >
      {framed ? (
        <div className="absolute inset-x-0 top-0 z-20 flex h-10 items-center justify-between gap-3 px-3">
          <span className="font-mono text-muted-foreground text-xs" data-testid="device-name">
            {framed.name} · {framed.width} × {framed.height}
          </span>
          <SegmentedControl
            aria-label="Zoom"
            size="sm"
            value={zoom}
            onValueChange={(value) => onZoom(value === "100" ? "100" : "fit")}
            options={[
              { value: "fit", label: `Fit ${Math.round(fit * 100)}%` },
              { value: "100", label: "100%" },
            ]}
          />
        </div>
      ) : null}
      {/* The same elements for every device, so a device change resizes the frame, never reloads it. */}
      <div
        data-testid="device-scroller"
        className={
          framed
            ? "absolute inset-x-0 top-10 bottom-0 overflow-auto px-6 pb-6"
            : "absolute inset-0 overflow-hidden"
        }
      >
        <div
          className={framed ? "mx-auto" : "h-full w-full"}
          style={outer ? { width: outer.width * scale, height: outer.height * scale } : undefined}
        >
          <div
            data-testid="device-frame"
            data-device-frame={framed ? device : undefined}
            className={
              framed
                ? `relative origin-top-left ${device === "phone" ? "bg-media-ground" : "bg-muted ring-1 ring-border"}`
                : "relative h-full w-full"
            }
            style={
              framed && outer
                ? {
                    width: outer.width,
                    height: outer.height,
                    padding: framed.bezel,
                    borderRadius: framed.radius,
                    transform: scale === 1 ? undefined : `scale(${scale})`,
                  }
                : undefined
            }
          >
            <div
              aria-busy={pending ? true : undefined}
              className={`relative overflow-hidden bg-background ${framed ? "" : "h-full w-full"} ${
                pending ? "pointer-events-none opacity-45 saturate-50" : ""
              }`}
              style={
                framed
                  ? {
                      width: framed.width,
                      height: framed.height,
                      borderRadius: framed.radius - framed.bezel,
                    }
                  : undefined
              }
            >
              {frames.map((frame, index) => (
                <iframe
                  key={frame.id}
                  ref={(element) => {
                    if (element) elements.current.set(frame.id, element);
                  }}
                  title={`${title} example: ${exampleTitle}`}
                  src={frame.src}
                  data-testid={index === 0 ? "component-preview" : "component-preview-next"}
                  data-loads="0"
                  onLoad={(event) => {
                    const element = event.currentTarget;
                    element.dataset.loads = String(Number(element.dataset.loads ?? 0) + 1);
                  }}
                  aria-hidden={index === 0 ? undefined : true}
                  tabIndex={index === 0 ? undefined : -1}
                  className={`absolute inset-0 h-full w-full bg-background ${index === 0 ? "" : "invisible"}`}
                />
              ))}
            </div>
            {device === "phone" ? (
              <span
                aria-hidden="true"
                className="absolute top-5 left-1/2 h-7 w-28 -translate-x-1/2 rounded-full bg-media-ground"
              />
            ) : null}
          </div>
        </div>
      </div>
      {pending ? (
        <div
          role="status"
          aria-label="Loading preview"
          data-testid="preview-loading"
          className="absolute top-1/2 left-1/2 z-30 flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface shadow-pop"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            focusable={false}
            className="size-4 animate-spin fill-none stroke-current text-muted-foreground motion-reduce:animate-none"
            strokeWidth="2.5"
            strokeLinecap="round"
          >
            <path d="M21 12a9 9 0 1 1-6.2-8.56" />
          </svg>
        </div>
      ) : null}
    </div>
  );
}
