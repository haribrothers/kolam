import { useEffect, useRef } from "react";
import { ScrollProgress, type ScrollProgressProps } from ".";

const states: readonly [string, number, ScrollProgressProps][] = [
  ["a third of the way", 0.33, {}],
  ["position: bottom, thickness: 8", 0.6, { position: "bottom", thickness: 8 }],
  ["marks: 7, ends: round", 0.5, { marks: 7, ends: "round", track: true }],
  ["at the end", 1, { color: "chart-2", track: true }],
];

function Read({ to, name, props }: { to: number; name: string; props: ScrollProgressProps }) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = box.current;
    if (node) node.scrollTop = (node.scrollHeight - node.clientHeight) * to;
  }, [to]);
  return (
    <div className="relative overflow-clip rounded-surface border border-border">
      <ScrollProgress target={box} {...props} />
      <section
        ref={box}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls needs the keyboard.
        tabIndex={0}
        aria-label={name}
        className="h-32 overflow-y-auto px-5 outline-none focus-visible:shadow-focus-ring"
      >
        {["Warp", "Weft", "Selvedge", "Border", "Pallu", "Fringe"].map((part) => (
          <p key={part} className="my-6 text-foreground">
            {part}
          </p>
        ))}
      </section>
    </div>
  );
}

/** The line part of the way and at the end, along the bottom, and through a row of dots. */
export function ScrollProgressStates() {
  return (
    <div className="grid w-full max-w-3xl grid-cols-2 gap-6">
      {states.map(([name, to, props]) => (
        <div key={name} className="flex min-w-0 flex-col gap-2">
          <p className="caption text-muted-foreground">{name}</p>
          <Read to={to} name={name} props={props} />
        </div>
      ))}
    </div>
  );
}
