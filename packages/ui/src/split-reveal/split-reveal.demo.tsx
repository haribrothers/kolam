import { SplitReveal } from ".";

export function SplitRevealDemo() {
  return (
    <div className="flex max-w-xl flex-col gap-3">
      <SplitReveal
        as="h2"
        text="Ship your design system"
        className="font-semibold text-4xl text-foreground tracking-tight"
      />
      <SplitReveal
        as="p"
        text="Tokens, components and motion that already agree with each other."
        effect="blur"
        className="text-muted-foreground"
      />
    </div>
  );
}
