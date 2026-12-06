"use client";

import { SegmentedControl } from "@internal/ui/components/segmented-control";
import type { Primitives } from "@internal/ui/primitives";
import { useEffect, useRef, useState } from "react";

const names: Record<Primitives, string> = { "base-ui": "Base UI", radix: "Radix" };

/**
 * Switches the "Delete project?" sample between Base UI and Radix. The sample is the real alert
 * dialog rendered on that primitive in a frame of its own, loaded only as the card comes near the
 * screen so it never competes with the top of the page. It is a picture here, so nothing inside
 * takes focus.
 */
export function PrimitivesDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const [primitives, setPrimitives] = useState<Primitives>("base-ui");
  const [near, setNear] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        setNear(true);
      },
      { rootMargin: "300px 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="flex h-full flex-col items-center gap-3 p-4">
      <SegmentedControl
        aria-label="Primitive"
        value={primitives}
        onValueChange={(value) => setPrimitives(value as Primitives)}
        options={[
          { value: "base-ui", label: "Base UI" },
          { value: "radix", label: "Radix" },
        ]}
      />
      <p className="sr-only" aria-live="polite">
        The Delete project? dialog, rendered on {names[primitives]}.
      </p>
      {near ? (
        <iframe
          key={primitives}
          src={`/preview/dialog-sample?primitives=${primitives}`}
          title={`Delete project? dialog on ${names[primitives]}`}
          data-primitives={primitives}
          inert
          tabIndex={-1}
          className="h-52 w-full max-w-96 rounded-lg"
        />
      ) : (
        <div aria-hidden="true" className="h-52 w-full max-w-96" />
      )}
    </div>
  );
}
