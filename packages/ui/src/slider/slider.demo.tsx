"use client";

import { useState } from "react";
import { Slider, type SliderProps } from ".";

const formatRupees = { style: "currency", currency: "INR", maximumFractionDigits: 0 } as const;

export function SliderDemo(preview: Partial<SliderProps>) {
  const [volume, setVolume] = useState<number[]>([48]);
  const [price, setPrice] = useState<number[]>([2000, 8000]);
  return (
    <div className="flex max-w-sm flex-col gap-10 pt-6">
      <div className="flex flex-col gap-2">
        <div className="flex justify-between text-sm">
          <span id="volume-label" className="font-medium">
            Volume
          </span>
          <span className="text-muted-foreground tabular-nums">{volume[0]}</span>
        </div>
        <Slider
          aria-labelledby="volume-label"
          value={volume}
          onValueChange={(next) => setVolume(next as number[])}
          {...preview}
        />
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex justify-between text-sm">
          <span className="font-medium">Price</span>
          <span className="text-muted-foreground tabular-nums">
            {price
              .map((value) => new Intl.NumberFormat("en-IN", formatRupees).format(value))
              .join(" – ")}
          </span>
        </div>
        <Slider
          aria-label="Price"
          min={0}
          max={10000}
          step={100}
          format={formatRupees}
          value={price}
          onValueChange={(next) => setPrice(next as number[])}
        />
      </div>
      <Slider aria-label="Opacity" defaultValue={[75]} marks={[0, 25, 50, 75, 100]} />
      <Slider aria-label="Brightness" defaultValue={[40]} disabled />
    </div>
  );
}
