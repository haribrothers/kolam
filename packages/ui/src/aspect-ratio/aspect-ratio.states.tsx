import { AspectRatio } from ".";

const ratios = [
  { label: "16:9", ratio: 16 / 9, width: "w-32" },
  { label: "4:3", ratio: 4 / 3, width: "w-24" },
  { label: "1:1", ratio: 1, width: "w-18" },
  { label: "9:16", ratio: 9 / 16, width: "w-12" },
] as const;

/** Every state on the Aspect ratio sheet: the common ratios side by side. */
export function AspectRatioStates() {
  return (
    <section className="flex max-w-3xl flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">ratios</p>
      <div className="flex items-end justify-center gap-3">
        {ratios.map(({ label, ratio, width }) => (
          <div key={label} className={width}>
            <AspectRatio ratio={ratio} className="rounded-control border border-border bg-muted">
              <div className="flex items-end p-1.5">
                <span className="code-sm font-semibold text-foreground">{label}</span>
              </div>
            </AspectRatio>
          </div>
        ))}
      </div>
    </section>
  );
}
