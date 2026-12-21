"use client";

import { useRef, useState } from "react";
import { Button } from "../button";
import { RangoliBloom, type RangoliBloomHandle } from ".";

export function RangoliBloomDemo() {
  const bloom = useRef<RangoliBloomHandle>(null);
  const [published, setPublished] = useState(false);
  return (
    <RangoliBloom
      ref={bloom}
      className="flex w-80 flex-col items-center gap-3 rounded-card border border-border bg-surface p-8"
    >
      <p className="font-medium text-foreground text-sm">Your first theme is ready</p>
      <Button
        onClick={(event) => {
          bloom.current?.bloom(event);
          setPublished(true);
        }}
      >
        Publish theme
      </Button>
      <p className="m-0 min-h-5 text-muted-foreground text-sm" aria-live="polite">
        {published ? "Theme published" : ""}
      </p>
    </RangoliBloom>
  );
}
