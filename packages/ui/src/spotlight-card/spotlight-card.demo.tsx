import { SpotlightCard } from ".";

export function SpotlightCardDemo() {
  return (
    <SpotlightCard className="flex max-w-sm flex-col gap-2 p-6">
      <h2 className="font-semibold text-foreground text-lg">Themes that follow you</h2>
      <p className="text-muted-foreground text-sm">
        Every component reads your tokens, so a new accent reaches the whole app at once.
      </p>
      <a
        href="#themes"
        className="mt-2 inline-flex items-center self-start font-medium text-accent-text text-sm underline pointer-coarse:min-h-touch-min"
      >
        Browse themes
      </a>
    </SpotlightCard>
  );
}
