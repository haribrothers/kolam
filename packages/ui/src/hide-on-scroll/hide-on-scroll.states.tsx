import { useHideOnScroll } from ".";

function Page({ edge }: { edge: "top" | "bottom" }) {
  const { ref } = useHideOnScroll<HTMLElement>({ edge });
  const bar = (
    <header
      ref={ref}
      className={`sticky bg-surface p-3 font-medium border-border ${edge === "top" ? "top-0" : "bottom-0"}`}
    >
      {edge === "top" ? "Header" : "Tabs"}
    </header>
  );
  return (
    <section
      aria-label={`Page with its bar at the ${edge}`}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a region that scrolls takes focus, so the keyboard can scroll it
      tabIndex={0}
      className="h-56 w-64 overflow-y-auto rounded-card border border-border outline-none focus-visible:shadow-focus-ring"
    >
      {edge === "top" ? bar : null}
      <p className="min-h-96 p-3 text-muted-foreground">Scroll down, then up.</p>
      {edge === "bottom" ? bar : null}
    </section>
  );
}

/** A header at rest at the top, and a bar of tabs at the bottom. */
export function HideOnScrollStates() {
  return (
    <div className="flex flex-wrap gap-6">
      <Page edge="top" />
      <Page edge="bottom" />
    </div>
  );
}
