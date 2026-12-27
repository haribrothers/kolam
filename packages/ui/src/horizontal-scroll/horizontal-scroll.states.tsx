import { useEffect, useRef } from "react";
import { HorizontalScroll, type HorizontalScrollProps } from ".";

const states: readonly [string, number, Partial<HorizontalScrollProps>][] = [
  ["at the first panel", 0, {}],
  ["half way", 0.5, {}],
  ["at the last panel, no line", 1, { progress: false }],
  ["recede: 0.3, panelWidth: 50", 0.5, { recede: 0.3, panelWidth: 50 }],
];

interface RowProps {
  to: number;
  name: string;
  props: Partial<HorizontalScrollProps>;
}
function Row({ to, name, props }: RowProps) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = box.current;
    if (node) node.scrollTop = (node.scrollHeight - node.clientHeight) * to;
  }, [to]);
  return (
    <div ref={box} className="h-48 overflow-y-auto rounded-surface border border-border">
      <HorizontalScroll label={name} gap={12} {...props}>
        {["Warp", "Weft", "Border", "Pallu"].map((part) => (
          <div key={part} className="h-28 rounded-control border border-border bg-surface p-4">
            <p className="m-0 font-semibold text-foreground">{part}</p>
          </div>
        ))}
      </HorizontalScroll>
    </div>
  );
}

/** The row at its first panel, half way and at its last, with and without its line. */
export function HorizontalScrollStates() {
  return (
    <div className="grid w-full max-w-4xl grid-cols-2 gap-6">
      {states.map(([name, to, props]) => (
        <div key={name} className="flex min-w-0 flex-col gap-2">
          <p className="caption text-muted-foreground">{name}</p>
          <Row to={to} name={name} props={props} />
        </div>
      ))}
    </div>
  );
}
