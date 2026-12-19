import { ContourLines } from ".";
import { contourLinesPresets } from "./presets";

/** Contour lines at rest in every preset, behind a quiet heading. */
export function ContourLinesStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(contourLinesPresets) as (keyof typeof contourLinesPresets)[]).map((preset) => (
        <section key={preset} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">preset: {preset}</p>
          <ContourLines
            preset={preset}
            className="flex h-56 items-center justify-center rounded-card border border-border bg-background"
          >
            <p data-quiet="" className="font-semibold text-2xl text-foreground">
              Forty trails, one map
            </p>
          </ContourLines>
        </section>
      ))}
    </div>
  );
}
