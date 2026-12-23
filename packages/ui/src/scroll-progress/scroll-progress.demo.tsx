import { useRef } from "react";
import { ScrollProgress } from ".";

export function ScrollProgressDemo() {
  const article = useRef<HTMLDivElement>(null);
  return (
    <div className="relative w-full max-w-md overflow-clip rounded-surface border border-border">
      <ScrollProgress target={article} />
      <section
        ref={article}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls needs the keyboard.
        tabIndex={0}
        aria-label="How a loom is warped"
        className="h-64 overflow-y-auto p-6 outline-none focus-visible:shadow-focus-ring"
      >
        <p className="m-0 font-semibold text-foreground text-lg">How a loom is warped</p>
        {[
          "Before a single row is woven, two people walk the length of the lane with the warp between them, combing it flat.",
          "The threads are sized with rice starch, brushed until they shine, and left to dry before the sun is high.",
          "Then each one is knotted to the last cloth's end, four thousand small knots, so the new warp follows the old one through.",
          "Only after that does the weaver sit down, press the first treadle and throw the shuttle across.",
        ].map((line) => (
          <p key={line} className="mt-4 mb-0 text-muted-foreground leading-relaxed">
            {line}
          </p>
        ))}
      </section>
    </div>
  );
}
