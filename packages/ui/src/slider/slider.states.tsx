import { type ReactNode, useEffect, useRef } from "react";
import { Slider } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col gap-3 px-2 pt-8 pb-2">{children}</div>
    </section>
  );
}

/** Forces the focus look on the thumbs inside, which the slider renders itself. */
function FocusedThumb({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    for (const thumb of ref.current?.querySelectorAll(".group\\/thumb") ?? []) {
      thumb.setAttribute("data-state-focus", "");
    }
  }, []);
  return <div ref={ref}>{children}</div>;
}

/** Every state on the Slider sheet: single, range, focus with the value, marks and disabled. */
export function SliderStates() {
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-4">
      <Panel label="single">
        <Slider aria-label="Volume" defaultValue={[60]} />
      </Panel>
      <Panel label="range">
        <Slider aria-label="Price" defaultValue={[25, 70]} />
      </Panel>
      <Panel label="focus + value">
        <FocusedThumb>
          <Slider aria-label="Volume" defaultValue={[48]} showValue />
        </FocusedThumb>
      </Panel>
      <Panel label="with marks">
        <Slider aria-label="Opacity" defaultValue={[75]} marks={[0, 25, 50, 75, 100]} />
      </Panel>
      <Panel label="disabled">
        <Slider aria-label="Brightness" defaultValue={[40]} disabled />
      </Panel>
    </div>
  );
}
