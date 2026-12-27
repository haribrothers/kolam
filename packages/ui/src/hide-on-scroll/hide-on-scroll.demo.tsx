import { useHideOnScroll } from ".";

export function HideOnScrollDemo() {
  const { ref } = useHideOnScroll<HTMLElement>();

  return (
    <section
      aria-label="Notes"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a region that scrolls takes focus, so the keyboard can scroll it
      tabIndex={0}
      className="h-64 overflow-y-auto rounded-card border"
    >
      <header ref={ref} className="sticky top-0 border-b bg-surface p-3 font-medium">
        Field notes
      </header>
      <div className="flex flex-col gap-4 p-4">
        {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((day) => (
          <p key={day} className="min-h-24">
            {day}
          </p>
        ))}
      </div>
    </section>
  );
}
