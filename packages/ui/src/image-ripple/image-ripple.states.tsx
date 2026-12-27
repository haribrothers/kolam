import { ImageRipple } from ".";

/** The image at rest in each style, and a heading. */
export function ImageRippleStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(["ripple", "grid", "turbulence"] as const).map((style) => (
        <section key={style} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">style: {style}</p>
          <ImageRipple
            style={style}
            src="/samples/images/mountains.webp"
            alt="Mountains at dawn"
            className="h-56 rounded-card"
          />
        </section>
      ))}
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">target: text</p>
        <ImageRipple target="text" text="Vanakkam" as="h2" className="h-56" />
      </section>
    </div>
  );
}
