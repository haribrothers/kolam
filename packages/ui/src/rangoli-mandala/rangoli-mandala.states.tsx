import { RangoliMandala } from ".";
import { rangoliMandalaPresets } from "./presets";

/** Rangoli mandala at rest in every preset, behind a quiet heading. */
export function RangoliMandalaStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(rangoliMandalaPresets) as (keyof typeof rangoliMandalaPresets)[]).map(
        (preset) => (
          <section key={preset} className="flex flex-col gap-2">
            <p className="caption text-muted-foreground">preset: {preset}</p>
            <RangoliMandala
              preset={preset}
              className="flex h-56 items-center justify-center rounded-card border border-border bg-background"
            >
              <p data-quiet="" className="font-semibold text-2xl text-foreground">
                Happy Onam
              </p>
            </RangoliMandala>
          </section>
        ),
      )}
    </div>
  );
}
