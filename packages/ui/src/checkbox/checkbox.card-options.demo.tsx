"use client";

import { useState } from "react";
import { Checkbox } from ".";

const sections = [
  { id: "summary", label: "Summary", description: "Totals and the change since last month." },
  { id: "charts", label: "Charts", description: "Revenue and orders by week." },
  { id: "orders", label: "Order list", description: "Every order, one row each." },
];

export function CheckboxCardOptionsDemo() {
  const [included, setIncluded] = useState(["summary", "charts"]);
  return (
    <fieldset className="mx-auto flex w-full max-w-sm flex-col gap-3">
      <legend className="mb-3 font-medium text-sm">Include in the report</legend>
      {/* A card checkbox is clickable all over, which suits a short list of larger choices. */}
      {sections.map((section) => (
        <Checkbox
          key={section.id}
          variant="card"
          label={section.label}
          description={section.description}
          checked={included.includes(section.id)}
          onCheckedChange={(checked) =>
            setIncluded((current) =>
              checked ? [...current, section.id] : current.filter((id) => id !== section.id),
            )
          }
        />
      ))}
      <p className="text-muted-foreground text-sm">
        {`${included.length} of ${sections.length} sections included`}
      </p>
    </fieldset>
  );
}
