import { ScrollTextReveal } from ".";

export function ScrollTextRevealDemo() {
  return (
    <section
      aria-label="Our promise"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls must take the keyboard
      tabIndex={0}
      className="h-80 w-full max-w-xl overflow-y-auto rounded-card border border-border px-6 outline-none focus-visible:shadow-focus-ring"
    >
      <p className="py-40 text-center text-muted-foreground text-sm">Scroll to read</p>
      <ScrollTextReveal className="font-medium text-2xl leading-snug">
        A design system is a <strong>promise</strong> between people who may never meet. Every
        colour, every corner and every pause was chosen once, with care.
      </ScrollTextReveal>
      <p className="py-40 text-center text-muted-foreground text-sm">Thank you for reading</p>
    </section>
  );
}
