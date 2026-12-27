import * as content from "./gallery-content.ts";
import type { CodeSource } from "./live-playground/code.ts";

/**
 * What each carousel's, gallery's and scroll effect's code writes around its controls: the content
 * its playground shows, read from the content the preview itself uses.
 */

type Extra = Pick<CodeSource, "declarations" | "fixed" | "children">;

const list = (name: string, rows: readonly object[]) =>
  `const ${name} = [\n${rows
    .map(
      (row) =>
        `  { ${Object.entries(row)
          .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
          .join(", ")} },`,
    )
    .join("\n")}\n]`;

export const galleryCode: Readonly<Record<string, Extra>> = {
  "ring-carousel": {
    declarations: list("walks", content.walks),
    fixed: ["items={walks}", 'label="A year of walks"'],
  },
  "cover-rail": {
    declarations: list("records", content.records),
    fixed: ["items={records}", 'label="New records"', "defaultIndex={3}"],
  },
  "depth-rail": {
    declarations: list("stays", content.stays),
    fixed: ["items={stays}", 'label="Places to stay"'],
  },
  orbit: {
    declarations: list(
      "tools",
      content.tools.map(({ id, label }) => ({
        label,
        src: `/logos/${id}.svg`,
        href: `/with/${id}`,
      })),
    ),
    fixed: ["items={tools}", 'label="Works with"', "center={<Logo />}"],
  },
  "marquee-wall": {
    declarations: list("photos", content.photos),
    fixed: ["items={photos}", 'label="Photos from the road"'],
  },
  "expanding-row": {
    declarations: list("houses", content.houses),
    fixed: ["items={houses}", 'label="Houses to stay in"'],
  },
  "masonry-grid": {
    declarations: list("prints", content.prints),
    fixed: ["items={prints}", 'label="Prints for sale"'],
  },
  "helix-gallery": {
    declarations: list("walks", content.album),
    fixed: ["items={walks}", 'label="A year of walks"'],
  },
  "pulli-globe": {
    declarations: `${list("cities", content.cities)}\n\n${list("orders", content.shipments)}`,
    fixed: ["points={cities}", "arcs={orders}", 'label="Where our customers are"'],
  },
  "sphere-gallery": {
    declarations: list("courtyard", content.courtyard),
    fixed: ["images={courtyard}", 'label="Around the workshop"'],
  },
  "scroll-progress": { fixed: [] },
  "sticky-reveal": {
    declarations: list("steps", content.staySteps),
    fixed: ["steps={steps}"],
  },
  "scroll-cards": {
    declarations: list("houses", content.houses.slice(0, 4)),
    children: `{houses.map((house) => (
  <article key={house.title}>
    <img src={house.src} alt={house.alt} className="block h-48 w-full object-cover" />
    <div className="p-5">
      <h3 className="font-semibold text-lg">{house.title}</h3>
      <p className="text-muted-foreground">{house.text}</p>
    </div>
  </article>
))}`,
  },
  "horizontal-scroll": {
    declarations: list("walks", content.journeys),
    fixed: ['label="A year of walks"'],
    children: `{walks.map((walk) => (
  <article key={walk.title}>
    <img src={walk.src} alt={walk.alt} className="h-64 w-full rounded-surface object-cover" />
    <h3 className="mt-3 font-semibold text-lg">{walk.title}</h3>
    <p className="text-muted-foreground">{walk.text}</p>
  </article>
))}`,
  },
  "scroll-grow": {
    children: '<video src="/cabin.mp4" autoPlay muted loop playsInline />',
  },
  "scroll-tilt": {
    children: '<img src="/bookings.webp" alt="This week\'s bookings" />',
  },
};
