"use client";

import {
  type ChangeEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useStill } from "../../system/effect";
import { withPreset } from "../../system/preset";
import { Input } from "../input";
import { arcInputPresets } from "./presets";
import { type ArcInputProps, arcInputKeyframes, arcInputStyles } from "./styles";

/** The field's height and the room inside it before the text, in px. */
const height = 44;
const pad = 14;

/** True on screens 640 px wide or wider, where the field bows. */
function useWide() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    if (typeof matchMedia !== "function") return;
    const query = matchMedia("(min-width: 640px)");
    const update = () => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return wide;
}

/** Its width, followed as it changes. */
function useWidth(element: { current: HTMLElement | null }) {
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const node = element.current;
    if (!node) return;
    setWidth(node.clientWidth);
    if (typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(() => setWidth(node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, [element]);
  return width;
}

/**
 * A text field that bows in a gentle arc: its box, its text, the caret and the selection follow
 * the curve, while a real input underneath takes the typing, selection and keyboard. Under 640 px,
 * with reduced motion and with `curve` 0 it is a straight field.
 */
export function ArcInput(props: ArcInputProps) {
  const {
    label = "Your name",
    curve: asked = 0.15,
    bend = "arch",
    placeholder,
    className,
    value,
    defaultValue,
    onChange,
    id: givenId,
    ...rest
  } = withPreset(props, arcInputPresets);
  const own = useId();
  const id = givenId ?? own;
  const stage = useRef<HTMLDivElement | null>(null);
  const input = useRef<HTMLInputElement | null>(null);
  const text = useRef<SVGTextElement | null>(null);
  const still = useStill(stage);
  const wide = useWide();
  // Until it is measured (and when drawn on the server) it is drawn at a usual width.
  const width = useWidth(stage) || 320;
  const curve = Math.min(0.3, Math.max(0, asked));
  const [typed, setTyped] = useState(String(value ?? defaultValue ?? ""));
  const shown = value !== undefined ? String(value) : typed;
  const [caret, setCaret] = useState({ x: 0, y: 0, angle: 0, from: 0, to: 0, scroll: 0 });

  // How high the middle rises above the ends, and the sign of the bow.
  const rise = Math.round(width * curve * 0.5);
  const sign = bend === "arch" ? -1 : 1;
  const top = bend === "arch" ? rise : 0;
  const mid = top + height / 2 + 2;
  const curveAt = (y: number, inset: number) =>
    `M${inset} ${y}Q${width / 2} ${y + sign * 2 * rise} ${width - inset} ${y}`;
  const band = `${curveAt(mid - height / 2, 0)}L${width} ${mid + height / 2}Q${width / 2} ${mid + height / 2 + sign * 2 * rise} 0 ${mid + height / 2}Z`;
  const baseline = curveAt(mid + 5.5, 0);
  const pathId = `${id}-arc`;

  /** Where the caret and the selection are on the arc, from the input's own selection. */
  const follow = useCallback(() => {
    const field = input.current;
    const line = text.current;
    if (!field || !line || typeof line.getNumberOfChars !== "function") return;
    const from = field.selectionStart ?? 0;
    const to = field.selectionEnd ?? from;
    const count = line.getNumberOfChars();
    const at = field.selectionDirection === "backward" ? from : to;
    let point = { x: pad, y: mid + 5.5 };
    let angle = 0;
    try {
      if (count > 0) {
        const end = at >= count;
        const spot = end ? line.getEndPositionOfChar(count - 1) : line.getStartPositionOfChar(at);
        point = { x: spot.x, y: spot.y };
        angle = line.getRotationOfChar(Math.min(at, count - 1));
      }
      const length = (index: number) =>
        index > 0 ? line.getSubStringLength(0, Math.min(index, count)) : 0;
      setCaret({ ...point, angle, from: length(from), to: length(to), scroll: field.scrollLeft });
    } catch {
      // A character the font has no shape for: leave the caret where it was.
    }
  }, [mid]);

  useLayoutEffect(() => follow(), [follow, shown, width, curve, bend]);
  useEffect(() => {
    const changed = () => {
      if (document.activeElement === input.current) follow();
    };
    document.addEventListener("selectionchange", changed);
    return () => document.removeEventListener("selectionchange", changed);
  }, [follow]);

  // A press on the arc puts the caret at the nearest character there, and a drag selects.
  const anchor = useRef<number | undefined>(undefined);
  const indexAt = (event: PointerEvent<HTMLDivElement>) => {
    const line = text.current;
    const box = stage.current?.getBoundingClientRect();
    if (!line || !box || typeof line.getNumberOfChars !== "function") return 0;
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    let best = 0;
    let far = Number.POSITIVE_INFINITY;
    const count = line.getNumberOfChars();
    for (let index = 0; index <= count; index++) {
      const spot =
        index < count ? line.getStartPositionOfChar(index) : line.getEndPositionOfChar(count - 1);
      const distance = Math.hypot(spot.x - x, (spot.y - y) * 0.4);
      if (distance < far) {
        far = distance;
        best = index;
      }
    }
    return count === 0 ? 0 : best;
  };
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const field = input.current;
    if (!field || field.disabled || event.button !== 0) return;
    event.preventDefault();
    field.focus();
    const index = indexAt(event);
    anchor.current = index;
    field.setSelectionRange(index, index);
    event.currentTarget.setPointerCapture?.(event.pointerId);
    follow();
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const field = input.current;
    if (anchor.current === undefined || !field) return;
    const index = indexAt(event);
    const start = Math.min(anchor.current, index);
    const end = Math.max(anchor.current, index);
    field.setSelectionRange(start, end, index < anchor.current ? "backward" : "forward");
    follow();
  };
  const onPointerUp = () => {
    anchor.current = undefined;
  };

  const changed = (event: ChangeEvent<HTMLInputElement>) => {
    if (value === undefined) setTyped(event.target.value);
    onChange?.(event);
  };

  const styles = arcInputStyles();
  const straight = still || !wide || curve === 0;
  return (
    <div
      className={styles.root({ className })}
      data-slot="arc-input"
      data-still={still ? "" : undefined}
      data-straight={straight ? "" : undefined}
    >
      <label htmlFor={id} className={styles.label()}>
        {label}
      </label>
      {straight ? (
        <div ref={stage}>
          <Input
            {...rest}
            id={id}
            value={value}
            defaultValue={value === undefined ? typed : undefined}
            placeholder={placeholder}
            onChange={changed}
          />
        </div>
      ) : (
        // A press anywhere on the drawing places the caret on the arc; the input takes the typing.
        <div
          ref={stage}
          className={styles.stage()}
          style={{ height: top + height + 4 + (bend === "smile" ? rise : 0) }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <style href="arc-input" precedence="kolam">
            {arcInputKeyframes}
          </style>
          <svg
            aria-hidden="true"
            className={styles.art()}
            width={width}
            height={top + height + 4 + (bend === "smile" ? rise : 0)}
          >
            <defs>
              <path id={pathId} d={baseline} />
              <clipPath id={`${id}-clip`}>
                <path d={band} />
              </clipPath>
            </defs>
            <path d={band} className={styles.halo()} />
            <path d={band} className={styles.band()} />
            <g clipPath={`url(#${id}-clip)`}>
              {caret.to > caret.from ? (
                <path
                  d={curveAt(mid, 0)}
                  className={styles.selection()}
                  strokeWidth={24}
                  strokeDasharray={`0 ${pad - caret.scroll + caret.from} ${caret.to - caret.from} 100000`}
                />
              ) : null}
              <text ref={text} className={shown ? styles.text() : styles.placeholder()}>
                <textPath href={`#${pathId}`} startOffset={pad - caret.scroll}>
                  {shown || placeholder || ""}
                </textPath>
              </text>
              {caret.to === caret.from ? (
                <line
                  x1={0}
                  y1={-14}
                  x2={0}
                  y2={4}
                  className={styles.caret()}
                  transform={`translate(${shown ? caret.x : pad} ${caret.y}) rotate(${caret.angle})`}
                />
              ) : null}
            </g>
          </svg>
          <input
            {...rest}
            ref={input}
            id={id}
            value={value}
            defaultValue={value === undefined ? typed : undefined}
            placeholder={placeholder}
            onChange={changed}
            onKeyUp={follow}
            onSelect={follow}
            onFocus={follow}
            className={styles.input()}
          />
        </div>
      )}
    </div>
  );
}
