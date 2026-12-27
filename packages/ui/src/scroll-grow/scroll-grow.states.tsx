import { useEffect, useRef } from "react";
import { ScrollGrow, type ScrollGrowProps } from ".";

const states: readonly [string, number, Partial<ScrollGrowProps>][] = [
  ["at first", 0, {}],
  ["with a title", 0, { title: "Past the last road" }],
  ["half way", 0.4, { title: "Past the last road" }],
  ["at its full width, endRadius: 24", 1, { endRadius: 24 }],
];

interface FrameProps {
  to: number;
  name: string;
  props: Partial<ScrollGrowProps>;
}
function Frame({ to, name, props }: FrameProps) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = box.current;
    if (node) node.scrollTop = (node.scrollHeight - node.clientHeight) * to;
  }, [to]);
  return (
    <section
      ref={box}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls needs the keyboard.
      tabIndex={0}
      aria-label={name}
      className="h-60 overflow-y-auto rounded-surface border border-border outline-none focus-visible:shadow-focus-ring"
    >
      <ScrollGrow {...props}>
        <img src="/samples/images/aurora.webp" alt="A cabin under the aurora" />
      </ScrollGrow>
    </section>
  );
}

/** The frame as a card, with a title over it, part of the way and at its full width. */
export function ScrollGrowStates() {
  return (
    <div className="grid w-full max-w-4xl grid-cols-2 gap-6">
      {states.map(([name, to, props]) => (
        <div key={name} className="flex min-w-0 flex-col gap-2">
          <p className="caption text-muted-foreground">{name}</p>
          <Frame to={to} name={name} props={props} />
        </div>
      ))}
    </div>
  );
}
