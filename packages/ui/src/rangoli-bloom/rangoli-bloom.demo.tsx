"use client";

import { useRef, useState } from "react";
import { Button } from "../button";
import { RangoliBloom, type RangoliBloomHandle } from ".";

export function RangoliBloomDemo() {
  const bloom = useRef<RangoliBloomHandle>(null);
  const [published, setPublished] = useState(false);
  return (
    <div className="flex w-80 flex-col items-center gap-1 rounded-card border border-border bg-surface p-6 text-center">
      <p className="m-0 font-medium text-foreground text-sm">Your first theme is ready</p>
      {/* The rangoli wraps the button and draws behind it, in room kept clear of the words. */}
      <div className="flex h-48 w-full items-center justify-center">
        <RangoliBloom ref={bloom}>
          <Button
            onClick={(event) => {
              bloom.current?.bloom(event);
              setPublished(true);
            }}
          >
            Publish theme
          </Button>
        </RangoliBloom>
      </div>
      <p className="m-0 min-h-5 text-muted-foreground text-sm" aria-live="polite">
        {published ? "Theme published" : ""}
      </p>
    </div>
  );
}
