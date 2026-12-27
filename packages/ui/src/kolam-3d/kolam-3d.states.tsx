import { Kolam3D, type Kolam3DProps } from ".";

const states: readonly [string, Partial<Kolam3DProps>][] = [
  ["pattern: sikku", {}],
  ["pattern: lotus", { pattern: "lotus", lineColor: "accent", dotColor: "foreground" }],
  ["pattern: wave, width: 1", { pattern: "wave", width: 1, lineColor: "chart-2" }],
  ["material: brass, dots: off", { material: "brass", dots: false }],
];

/** Each pattern as its flat drawing, which it shows whenever nothing may move. */
export function Kolam3dStates() {
  return (
    <div data-reduced-motion="always" className="grid max-w-4xl grid-cols-2 gap-6">
      {states.map(([name, props]) => (
        <section key={name} className="flex min-w-0 flex-col gap-2">
          <p className="caption text-muted-foreground">{name}</p>
          <Kolam3D label={name} {...props} />
        </section>
      ))}
    </div>
  );
}
