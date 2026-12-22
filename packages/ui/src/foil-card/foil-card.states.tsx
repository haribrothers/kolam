import { FoilCard } from ".";

/** Each layout and finish, held still so its picture never changes. */
export function FoilCardStates() {
  const card = {
    name: "Anjali Rao",
    role: "Design engineer",
    handle: "@anjali",
    status: "Available",
    badge: "Kolam Summit",
    number: "KS 0417",
    portrait: "/samples/images/portrait.webp",
    art: "/samples/images/aurora.webp",
    width: 240,
  };
  return (
    <div data-reduced-motion="always" className="grid w-fit grid-cols-3 gap-6">
      {(
        ["zari", "festival", "silver-pass", "pulli-glitter", "peacock", "temple-brass"] as const
      ).map((preset) => (
        <section key={preset} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">{preset}</p>
          <FoilCard {...card} preset={preset} />
        </section>
      ))}
    </div>
  );
}
