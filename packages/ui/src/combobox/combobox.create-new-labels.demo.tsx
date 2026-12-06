"use client";

import { useState } from "react";
import { Label } from "../label";
import { Combobox } from ".";

export function ComboboxCreateNewLabelsDemo() {
  const [labels, setLabels] = useState(
    ["Bug", "Design", "Docs", "Question"].map((label) => ({ value: label.toLowerCase(), label })),
  );
  const [chosen, setChosen] = useState(["bug", "design"]);
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-2">
      <Label htmlFor="combobox-create-labels">Labels</Label>
      {/* Typing a label that doesn't exist offers to add it. A new label is its own value. */}
      <Combobox
        id="combobox-create-labels"
        items={labels}
        multiple
        creatable
        value={chosen}
        onValueChange={(value) => setChosen([value].flat())}
        onCreate={(label) => setLabels((current) => [...current, { value: label, label }])}
        placeholder="Add a label"
        aria-describedby="combobox-create-hint"
      />
      <p id="combobox-create-hint" className="text-muted-foreground text-xs">
        {`${chosen.length} of ${labels.length} labels on this issue`}
      </p>
    </div>
  );
}
