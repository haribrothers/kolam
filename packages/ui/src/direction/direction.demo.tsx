"use client";

import { useState } from "react";
import { ChevronRightIcon, StarIcon } from "../../demo/icons";
import { Slider } from "../slider";
import { Direction } from ".";

function Member({ name, title, testId }: { name: string; title: string; testId: string }) {
  return (
    <a
      href="#member"
      data-testid={testId}
      className="flex items-center gap-3 rounded-card border border-border bg-surface ps-3 pe-4 py-2.5 text-start"
    >
      <span
        data-testid={`${testId}-avatar`}
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-subtle font-semibold text-accent-text text-xs"
      >
        AK
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-medium text-sm">{name}</span>
        <span className="text-muted-foreground text-xs">{title}</span>
      </span>
      <span data-testid={`${testId}-star`} className="flex size-icon-md text-muted-foreground">
        <StarIcon />
      </span>
      <span data-testid={`${testId}-chevron`} className="flex size-icon-md text-muted-foreground">
        <ChevronRightIcon />
      </span>
    </a>
  );
}

export function DirectionDemo() {
  const [ltrVolume, setLtrVolume] = useState<number[]>([40]);
  const [rtlVolume, setRtlVolume] = useState<number[]>([40]);
  return (
    <div className="grid max-w-3xl gap-8 sm:grid-cols-2">
      <Direction dir="ltr">
        <section aria-label="Left to right" className="flex flex-col gap-6">
          <Member name="Asha Kumar" title="Owner" testId="ltr-member" />
          <div className="flex flex-col gap-2">
            <span id="ltr-volume" className="font-medium text-sm">
              Volume {ltrVolume[0]}
            </span>
            <Slider
              aria-labelledby="ltr-volume"
              value={ltrVolume}
              onValueChange={(next) => setLtrVolume(next as number[])}
            />
          </div>
        </section>
      </Direction>
      <Direction dir="rtl">
        <section aria-label="من اليمين إلى اليسار" lang="ar" className="flex flex-col gap-6">
          <Member name="آشا كومار" title="مالكة" testId="rtl-member" />
          <div className="flex flex-col gap-2">
            <span id="rtl-volume" className="font-medium text-sm">
              الصوت {rtlVolume[0]}
            </span>
            <Slider
              aria-labelledby="rtl-volume"
              value={rtlVolume}
              onValueChange={(next) => setRtlVolume(next as number[])}
            />
          </div>
        </section>
      </Direction>
    </div>
  );
}
