"use client";

import { Slider, type SliderProps } from ".";

/** One Slider with exactly the props the docs preview sets. */
export function SliderPlayground(props: Partial<SliderProps>) {
  return (
    <div className="flex w-full max-w-sm flex-col">
      <Slider aria-label="Volume" defaultValue={40} {...props} />
    </div>
  );
}
