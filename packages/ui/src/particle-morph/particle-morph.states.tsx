import { ParticleMorph, type ParticleMorphProps } from ".";

const states: readonly [string, Partial<ParticleMorphProps>][] = [
  ["source: shape", {}],
  ["source: text, mark: square", { source: "text", mark: "square", size: 2.5 }],
  ["mark: stroke, blend: across", { mark: "stroke", blend: "across", count: 2600, active: 1 }],
  ["size: 4, count: 1200", { size: 4, count: 1200, color: "chart-2" }],
];

/** The finished shape in each mark, as it shows whenever nothing may move. */
export function ParticleMorphStates() {
  return (
    <div data-reduced-motion="always" className="grid max-w-4xl grid-cols-2 gap-6">
      {states.map(([name, props]) => (
        <section key={name} className="flex min-w-0 flex-col gap-2">
          <p className="caption text-muted-foreground">{name}</p>
          <ParticleMorph label={name} {...props} />
        </section>
      ))}
    </div>
  );
}
