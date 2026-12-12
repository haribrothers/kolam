"use client";

import { ColorPicker, type ColorPickerProps } from ".";

// Sample brand colours a person might pick. They are user data shown by the picker, not styling.
const brand = ["1C1917", "E0502A", "E8A317", "2F7A5B", "2F6FB0", "A3306E"].map(
  (code) => `#${code}`,
);
const white = `#${"FFFFFF"}`;

/** One ColorPicker with exactly the props the docs preview sets. */
export function ColorPickerPlayground(props: Partial<ColorPickerProps>) {
  return (
    <div className="flex w-full max-w-60 flex-col">
      <ColorPicker
        aria-label="Accent colour"
        defaultValue={brand[1]}
        swatches={brand}
        contrastAgainst={white}
        {...props}
      />
    </div>
  );
}
