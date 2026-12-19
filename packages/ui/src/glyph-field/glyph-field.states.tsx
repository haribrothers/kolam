import { GlyphField } from ".";
import { glyphFieldPresets } from "./presets";

/** Glyph field at rest in every preset, behind a quiet heading. */
export function GlyphFieldStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(glyphFieldPresets) as (keyof typeof glyphFieldPresets)[]).map((preset) => (
        <section key={preset} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">preset: {preset}</p>
          <GlyphField
            preset={preset}
            className="flex h-56 items-center justify-center rounded-card border border-border bg-background"
          >
            <p data-quiet="" className="font-semibold text-2xl text-foreground">
              Type that says where it is from
            </p>
          </GlyphField>
        </section>
      ))}
    </div>
  );
}
