"use client";

import { MotionConfig } from "@kolamui/motion";
import { generateScopedThemeBlock, tokens } from "@kolamui/tokens";
import { type ReactNode, useMemo } from "react";
import { type PlaygroundView, stageScopes, stageTheme } from "@/lib/live-playground/view";

/** Themes kolam.css carries itself, so the stage needs no scoped block for them. */
const builtIntoCss = new Set(["kolam", "high-contrast"]);

export interface PlaygroundStageProps {
  view: PlaygroundView;
  /** Changing it mounts the preview afresh, so effects that play once play again. */
  replay: number;
  /** The live preview. */
  children: ReactNode;
  /** A small control in the stage's top corner, such as a choice of sample content. */
  corner?: ReactNode;
  className?: string;
}

/**
 * The dotted stage a playground's preview plays on, in the toolbar's theme, mode and direction.
 * "Reduced motion" holds the preview in its still form, as the system setting would.
 */
export function PlaygroundStage({
  view,
  replay,
  children,
  corner,
  className,
}: PlaygroundStageProps) {
  const theme = stageTheme(view);
  const css = useMemo(
    () => (theme && !builtIntoCss.has(theme) ? generateScopedThemeBlock(tokens, theme) : null),
    [theme],
  );
  const scopes = stageScopes(view);
  return (
    <div {...scopes.theme} className={className}>
      {css ? <style>{css}</style> : null}
      <div
        {...scopes.mode}
        data-testid="playground-stage"
        data-reduced={view.reduced ? "" : undefined}
        className={`relative flex h-full min-h-64 items-center justify-center overflow-hidden bg-[radial-gradient(var(--border)_1px,transparent_1px)] bg-background-sunken bg-size-[16px_16px] p-8 text-foreground sm:min-h-80 ${corner ? "pt-16" : ""}`}
      >
        {corner ? <div className="absolute start-3 top-3 z-10">{corner}</div> : null}
        <MotionConfig reducedMotion={view.reduced ? "always" : "user"}>
          <div key={replay} className="flex w-full items-center justify-center">
            {children}
          </div>
        </MotionConfig>
      </div>
    </div>
  );
}
