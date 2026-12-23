import { useEffect, useRef } from "react";
import { ScrollTilt, type ScrollTiltProps } from ".";

const states: readonly [string, number, Partial<ScrollTiltProps>][] = [
  ["coming into view", 0.3, {}],
  ["in the middle", 0.5, {}],
  ["angle: 36, turn: -24", 0.3, { angle: 36, turn: -24 }],
];

interface PanelProps {
  to: number;
  name: string;
  props: Partial<ScrollTiltProps>;
}
function Panel({ to, name, props }: PanelProps) {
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
      className="h-72 overflow-y-auto rounded-surface border border-border px-8 outline-none focus-visible:shadow-focus-ring"
    >
      <ScrollTilt className="my-72" {...props}>
        <img
          src="/samples/images/building.webp"
          alt="A curved building by a pool"
          className="block h-40 w-full object-cover"
        />
      </ScrollTilt>
    </section>
  );
}

/** The panel as it comes in, upright in the middle, and with a turn as well. */
export function ScrollTiltStates() {
  return (
    <div className="grid w-full max-w-5xl grid-cols-3 gap-6">
      {states.map(([name, to, props]) => (
        <div key={name} className="flex min-w-0 flex-col gap-2">
          <p className="caption text-muted-foreground">{name}</p>
          <Panel to={to} name={name} props={props} />
        </div>
      ))}
    </div>
  );
}
