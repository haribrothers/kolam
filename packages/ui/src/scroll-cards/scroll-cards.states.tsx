import { useEffect, useRef } from "react";
import { ScrollCards, type ScrollCardsProps } from ".";

const states: readonly [string, number, Partial<ScrollCardsProps>][] = [
  ["at the start", 0, {}],
  ["the pile", 0.75, {}],
  ["offset: 24, tilt: 3", 0.75, { offset: 24, tilt: 3 }],
];

function Pile({ to, name, props }: { to: number; name: string; props: Partial<ScrollCardsProps> }) {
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
      className="h-72 overflow-y-auto rounded-surface border border-border bg-background-sunken px-5 outline-none focus-visible:shadow-focus-ring"
    >
      <ScrollCards {...props}>
        {["Warp", "Weft", "Border"].map((part) => (
          <div key={part} className="h-32 p-4">
            <p className="m-0 font-semibold text-foreground">{part}</p>
          </div>
        ))}
      </ScrollCards>
    </section>
  );
}

/** The cards before they pin and as a pile, close together and far apart. */
export function ScrollCardsStates() {
  return (
    <div className="grid w-full max-w-5xl grid-cols-3 gap-6">
      {states.map(([name, to, props]) => (
        <div key={name} className="flex min-w-0 flex-col gap-2">
          <p className="caption text-muted-foreground">{name}</p>
          <Pile to={to} name={name} props={props} />
        </div>
      ))}
    </div>
  );
}
