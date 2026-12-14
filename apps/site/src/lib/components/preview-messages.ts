import { isPreviewLook, type PreviewLook, type PreviewView } from "./preview-settings";

/**
 * The messages between a component page and its preview frame. The frame loads once per example
 * and primitives; theme, mode, look, the view and the props then reach it by `postMessage`, and it
 * applies them in place, so the preview never reloads or goes blank for them.
 *
 * frame → page, once it has painted: `kolam:preview-ready`
 * page → frame, then on every change: `kolam:preview-state`, the whole state each time with a
 *   rising `seq`, so a lost or late message can't leave the two out of step
 * frame → page, once a state is applied: `kolam:preview-applied`
 */

export const previewMessageVersion = 1;

export interface PreviewReady {
  type: "kolam:preview-ready";
  v: typeof previewMessageVersion;
  item: string;
  example: string;
  primitives: string;
}

export interface PreviewState {
  type: "kolam:preview-state";
  v: typeof previewMessageVersion;
  seq: number;
  theme: string;
  mode: "light" | "dark";
  look: PreviewLook;
  view: PreviewView;
  /** The changed props, by name; the frame checks each against its control. */
  props: Readonly<Record<string, string | number | boolean>>;
}

export interface PreviewApplied {
  type: "kolam:preview-applied";
  v: typeof previewMessageVersion;
  seq: number;
}

/** The longest a prop value in a message may be before the frame reads it as text. */
const valueMax = 200;

/**
 * A `kolam:preview-state` message checked as the query is: theme from the allowed list, mode,
 * look and view from theirs, and props as short strings, numbers or booleans under plain names.
 * The frame then runs each prop through its control's own check. Anything else is undefined.
 */
export function readPreviewState(
  data: unknown,
  themes: readonly string[],
): Omit<PreviewState, "type" | "v"> | undefined {
  if (!data || typeof data !== "object") return undefined;
  const message = data as Record<string, unknown>;
  if (message.type !== "kolam:preview-state" || message.v !== previewMessageVersion) return;
  const { seq, theme, mode, look, view, props } = message;
  if (typeof seq !== "number" || !Number.isSafeInteger(seq) || seq < 0) return undefined;
  if (typeof theme !== "string" || !themes.includes(theme)) return undefined;
  if (mode !== "light" && mode !== "dark") return undefined;
  if (!isPreviewLook(look)) return undefined;
  if (view !== "example" && view !== "single") return undefined;
  if (!props || typeof props !== "object" || Array.isArray(props)) return undefined;
  const checked: Record<string, string | number | boolean> = {};
  for (const [prop, value] of Object.entries(props)) {
    if (!/^[A-Za-z][A-Za-z0-9]*$/.test(prop)) continue;
    if (typeof value === "string" && value.length <= valueMax) checked[prop] = value;
    else if (typeof value === "number" && Number.isFinite(value)) checked[prop] = value;
    else if (typeof value === "boolean") checked[prop] = value;
  }
  return { seq, theme, mode, look, view, props: checked };
}

/** Whether `data` is the frame's ready message. */
export function isPreviewReady(data: unknown): data is PreviewReady {
  return (
    !!data &&
    typeof data === "object" &&
    (data as { type?: unknown }).type === "kolam:preview-ready" &&
    (data as { v?: unknown }).v === previewMessageVersion
  );
}

/** Whether `data` is the frame saying it applied a state. */
export function isPreviewApplied(data: unknown): data is PreviewApplied {
  return (
    !!data &&
    typeof data === "object" &&
    (data as { type?: unknown }).type === "kolam:preview-applied" &&
    (data as { v?: unknown }).v === previewMessageVersion &&
    typeof (data as { seq?: unknown }).seq === "number"
  );
}
