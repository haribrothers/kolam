import { PulliGlobe } from ".";

const cities = [
  { id: "kochi", lat: 9.9, lng: 76.3, label: "Kochi", note: "Workshop" },
  { id: "lisbon", lat: 38.7, lng: -9.1, label: "Lisbon" },
  { id: "nairobi", lat: -1.3, lng: 36.8, label: "Nairobi" },
  { id: "osaka", lat: 34.7, lng: 135.5, label: "Osaka" },
  { id: "perth", lat: -31.9, lng: 115.9, label: "Perth" },
];
const orders = ["lisbon", "nairobi", "osaka", "perth"].map((to) => ({ from: "kochi", to }));

const looks = {
  "pointShape: pulli": {},
  "pointShape: ring, focus": { pointShape: "ring", focus: "kochi" },
  "pointShape: lotus": { pointShape: "lotus", dotSize: 3 },
  "landOnly: off": { landOnly: false, rim: 0 },
} as const;

/** The globe as still pictures, as it is under reduced motion and without WebGL. */
export function PulliGlobeStates() {
  return (
    <div data-reduced-motion="always" className="grid max-w-5xl grid-cols-2 gap-6">
      {Object.entries(looks).map(([name, look]) => (
        <section key={name} className="flex min-w-0 flex-col gap-2">
          <p className="caption text-muted-foreground">{name}</p>
          <PulliGlobe
            points={cities}
            arcs={orders}
            label={`Customers, ${name}`}
            {...look}
            className="h-110"
          />
        </section>
      ))}
    </div>
  );
}
