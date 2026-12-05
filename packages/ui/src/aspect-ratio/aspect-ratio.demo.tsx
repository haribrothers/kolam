"use client";

import { AspectRatio } from ".";

const ratios = [
  { label: "16:9", ratio: 16 / 9, width: "w-64" },
  { label: "4:3", ratio: 4 / 3, width: "w-48" },
  { label: "1:1", ratio: 1, width: "w-36" },
  { label: "9:16", ratio: 9 / 16, width: "w-24" },
] as const;

export function AspectRatioDemo() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end gap-4">
        {ratios.map(({ label, ratio, width }) => (
          <div key={label} className={width}>
            <AspectRatio
              ratio={ratio}
              data-testid={`ratio-${label}`}
              className="rounded-control border border-border bg-muted"
            >
              <div className="flex items-end p-2">
                <span className="code-sm font-semibold text-foreground">{label}</span>
              </div>
            </AspectRatio>
          </div>
        ))}
      </div>
      <div data-testid="video-frame" className="w-full max-w-xl">
        <AspectRatio ratio={16 / 9} data-testid="video" className="rounded-card bg-muted">
          <div className="flex items-center justify-center text-foreground text-sm">
            Product tour, 2 minutes
          </div>
        </AspectRatio>
      </div>
    </div>
  );
}
