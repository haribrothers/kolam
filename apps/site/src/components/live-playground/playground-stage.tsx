"use client";

import { MotionConfig } from "@kolamui/motion";
import { generateScopedThemeBlock, tokens } from "@kolamui/tokens";
import { type ReactNode, useMemo } from "react";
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
          <div key={replay} data-testid="stage-scroll" className="h-full overflow-auto">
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
