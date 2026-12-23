import { BadgeSwing, type BadgeSwingProps } from ".";

const states: readonly [string, Partial<BadgeSwingProps>][] = [
  ["finish: gloss", {}],
  ["photo, metal: brass", { photo: "/samples/images/portrait.webp", metal: "brass" }],
  ["orientation: landscape, finish: brushed", { orientation: "landscape", finish: "brushed" }],
  [
    "badgeRadius: 1, strapWidth: 2, strap: chart-2",
    { badgeRadius: 1, strapWidth: 2, strap: "chart-2" },
  ],
];

/** The badge upright, with a photo, lying and round, each hanging still. */
export function BadgeSwingStates() {
  return (
    <div data-reduced-motion="always" className="grid max-w-4xl grid-cols-2 gap-6">
      {states.map(([name, props]) => (
        <section key={name} className="flex min-w-0 flex-col gap-2">
          <p className="caption text-muted-foreground">{name}</p>
          <BadgeSwing
            name="Anjali Rao"
            role="Design engineer"
            event="Pulli Conf 2027"
            label={name}
            {...props}
          />
        </section>
      ))}
    </div>
  );
}
