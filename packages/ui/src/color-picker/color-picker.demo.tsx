"use client";

import { useState } from "react";
import { ColorPicker, type ColorPickerProps } from ".";

// Sample brand colours a person might pick. They are user data shown by the picker, not styling.
const brand = ["1C1917", "E0502A", "E8A317", "2F7A5B", "2F6FB0", "A3306E"].map(
  (code) => `#${code}`,
);
const white = `#${"FFFFFF"}`;

export function ColorPickerDemo(preview: Partial<ColorPickerProps>) {
  const [accent, setAccent] = useState(brand[1] as string);
  return (
    <div className="flex flex-col gap-8">
      <div className="flex max-w-60 flex-col gap-1.5">
        <span aria-hidden="true" className="font-medium text-sm">
          Accent colour
        </span>
        <ColorPicker
          aria-label="Accent colour"
          value={accent}
          onValueChange={setAccent}
          swatches={brand}
          contrastAgainst={white}
          {...preview}
        />
      </div>
      <ColorPicker
        variant="inline"
        aria-label="Overlay colour"
        defaultValue={`${brand[4]}CC`}
        alpha
        swatches={brand}
      />
    </div>
  );
}
