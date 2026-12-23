import type { ReactNode } from "react";
import { customers } from "./content";

/** A mark for each customer in the row, drawn in the text's colour on a 20 × 20 grid. */
const marks: Record<(typeof customers.names)[number], ReactNode> = {
  Northwind: <path d="M3 16V4l14 12V4" />,
  Tidewater: (
    <path d="M2 7q4-4 8 0t8 0M2 13q4-4 8 0t8 0" />
  ),
  Brightpath: (
    <>
      <circle cx="10" cy="10" r="3" />
      <path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.5 1.5M14.2 14.2l1.5 1.5M4.3 15.7l1.5-1.5M14.2 5.8l1.5-1.5" />
    </>
  ),
  "Kestrel Bank": <path d="M10 2l8 6-8 10L2 8zM2 8h16" />,
  "Orbit Freight": (
    <>
      <circle cx="10" cy="10" r="7" />
      <circle cx="10" cy="3" r="1.75" className="fill-current" />
    </>
  ),
};

/** Who uses the product, in one quiet row. */
export function LogoRow() {
  return (
    <section
      aria-label="Customers who use it"
      data-slot="logo-row"
      className="bg-background px-4 pt-3 pb-11 text-muted-foreground sm:px-6"
    >
      <div className="mx-auto max-w-page text-center">
        <p className="text-sm">{customers.label}</p>
        <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-8 gap-y-5 font-semibold text-base sm:gap-x-12 lg:justify-between lg:px-10 lg:text-lg">
          {customers.names.map((name) => (
            <li key={name} className="flex items-center gap-2 whitespace-nowrap">
              <svg
                viewBox="0 0 20 20"
                aria-hidden="true"
                focusable={false}
                className="size-5 shrink-0 fill-none stroke-current"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {marks[name]}
              </svg>
              {name}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
