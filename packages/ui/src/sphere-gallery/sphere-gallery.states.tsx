import { SphereGallery } from ".";

const photos = [
  {
    src: "/samples/images/building.webp",
    alt: "A curved building by a pool",
    title: "Houses",
    text: "Six homes that open on a courtyard.",
    href: "#houses",
  },
  { src: "/samples/images/fern.webp", alt: "A fern unfurling in a forest", title: "Gardens" },
  { src: "/samples/images/shore.webp", alt: "Waves on a black sand beach", title: "Shores" },
  { src: "/samples/images/tram.webp", alt: "A tram on a hill street", title: "Streets" },
  { src: "/samples/images/cliffs.webp", alt: "A walker on sea cliffs", title: "Paths" },
  { src: "/samples/images/room.webp", alt: "A living room with a sofa", title: "Rooms" },
];

const looks = {
  "mode: gallery": {},
  "mode: menu": { mode: "menu" },
  "tileRadius: 50": { tileRadius: 50, columns: 24 },
  "mono: on": { mono: true, columns: 24, tileRadius: 6, gap: 0.08 },
} as const;

/** The dome and the menu as still pictures, as they are under reduced motion and without WebGL. */
export function SphereGalleryStates() {
  return (
    <div data-reduced-motion="always" className="grid max-w-5xl grid-cols-2 gap-6">
      {Object.entries(looks).map(([name, look]) => (
        <section key={name} className="flex min-w-0 flex-col gap-2">
          <p className="caption text-muted-foreground">{name}</p>
          <SphereGallery images={photos} label={`Work, ${name}`} {...look} className="h-96" />
        </section>
      ))}
    </div>
  );
}
