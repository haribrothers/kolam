"use client";

import { useState } from "react";
import { Button } from "../button";
import { Checkbox } from ".";

const files = ["Orders.csv", "Customers.csv", "Refunds.csv", "Stock levels.csv"];

export function CheckboxSelectAllDemo() {
  const [selected, setSelected] = useState(["Orders.csv", "Customers.csv"]);
  const all = selected.length === files.length;
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
      {/* The parent is indeterminate while only some rows are ticked; clicking it ticks them all. */}
      <Checkbox
        label="All files"
        checked={all ? true : selected.length > 0 ? "indeterminate" : false}
        onCheckedChange={(checked) => setSelected(checked ? files : [])}
      />
      <div className="flex flex-col gap-3 border-border border-t ps-7 pt-4">
        {files.map((file) => (
          <Checkbox
            key={file}
            label={file}
            checked={selected.includes(file)}
            onCheckedChange={(checked) =>
              setSelected((current) =>
                checked ? [...current, file] : current.filter((name) => name !== file),
              )
            }
          />
        ))}
      </div>
      <Button className="self-start" disabled={selected.length === 0}>
        {`Export ${selected.length} ${selected.length === 1 ? "file" : "files"}`}
      </Button>
    </div>
  );
}
