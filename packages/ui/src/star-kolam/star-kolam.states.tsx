import { StarKolam } from ".";
import { starKolamPresets } from "./presets";

/** Star kolam at rest in every preset, behind a quiet heading. */
export function StarKolamStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(starKolamPresets) as (keyof typeof starKolamPresets)[]).map((preset) => (
        <section key={preset} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">preset: {preset}</p>
          <StarKolam
            preset={preset}
            className="flex h-56 items-center justify-center rounded-card border border-border bg-background"
          >
            <p data-quiet="" className="font-semibold text-2xl text-foreground">
              Sleep under the stars
            </p>
          </StarKolam>
        </section>
      ))}
    </div>
  );
}
