"use client";

import { MotionConfig } from "@kolamui/motion";
import { generateScopedThemeBlock, tokens } from "@kolamui/tokens";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { type PlaygroundView, stageScopes, stageTheme } from "@/lib/live-playground/view";

import { FrameRate } from "./frame-rate";

/** Themes kolam.css carries itself, so the stage needs no scoped block for them. */
const builtIntoCss = new Set(["kolam", "high-contrast"]);

export interface PlaygroundStageProps {
  view: PlaygroundView;
  /** Changing it mounts the preview afresh, so effects that play once play again. */
  replay: number;
  /** The live preview. */
  children: ReactNode;
  /**
   * How the preview sits: in the middle of the plain stage, or filling it from edge to edge, as a
   * background or a scene with a backdrop of its own does.
   */
  layout?: "centre" | "fill";
  /** Takes the height it is given on a phone too, instead of its own 448 px. */
  fill?: boolean;
  /** What the item does with reduced motion, shown on the stage while that is on. */
  reducedLine?: ReactNode;
}

/** Whether a preview is larger than its stage, so the keyboard needs a way to scroll it. */
function useScrolls(replay: number, children: ReactNode) {
  const stage = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const node = stage.current;
    if (!node || typeof ResizeObserver !== "function") return;
    const sizes = new ResizeObserver(() =>
      setScrolls(node.scrollHeight > node.clientHeight || node.scrollWidth > node.clientWidth),
    );
    for (const part of [node, ...node.children]) sizes.observe(part);
    return () => sizes.disconnect();
  }, [replay, children]);
  return { stage, scrolls };
}

/**
 * The plain stage a playground's preview plays on, in the Style tab's theme, look, mode and
 * direction, with the frame rate in its corner. "Reduced motion" holds the preview in its still
 * form, as the system setting would, and says so under it. A preview taller than the stage scrolls inside it.
 */
export function PlaygroundStage({
  view,
  replay,
  children,
  layout = "centre",
  fill = false,
  reducedLine,
}: PlaygroundStageProps) {
  const theme = stageTheme(view);
  const css = useMemo(
    () => (theme && !builtIntoCss.has(theme) ? generateScopedThemeBlock(tokens, theme) : null),
    [theme],
  );
  const scopes = stageScopes(view);
  const edgeToEdge = layout === "fill";
  const { stage, scrolls } = useScrolls(replay, children);
  return (
    <div
      {...scopes.theme}
      className={`flex min-h-0 flex-1 flex-col ${fill ? "" : "max-sm:h-112 max-sm:flex-none"}`}
    >
      {css ? <style>{css}</style> : null}
      <div
        {...scopes.mode}
        data-testid="playground-stage"
        data-layout={layout}
        data-reduced={view.reduced ? "" : undefined}
        className={`relative min-h-0 flex-1 overflow-hidden text-foreground ${
          edgeToEdge ? "bg-background" : "bg-background-sunken"
        }`}
      >
        <MotionConfig reducedMotion={view.reduced ? "always" : "user"}>
          <div
            key={replay}
            ref={stage}
            data-testid="stage-scroll"
            className="h-full overflow-auto focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2"
            {...(scrolls ? { tabIndex: 0, role: "region", "aria-label": "Preview" } : {})}
          >
            {edgeToEdge ? (
              children
            ) : (
              <div className="flex min-h-full items-center justify-center p-8">{children}</div>
            )}
          </div>
        </MotionConfig>
        {view.reduced ? null : <FrameRate />}
      </div>
      {view.reduced && reducedLine ? (
        <p
          data-testid="stage-reduced-line"
          className="m-0 border-border border-t bg-surface px-4 py-2 text-muted-foreground text-xs"
        >
          {reducedLine}
        </p>
      ) : null}
    </div>
  );
}
