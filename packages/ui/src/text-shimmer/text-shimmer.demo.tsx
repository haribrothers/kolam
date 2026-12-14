import { TextShimmer } from ".";

export function TextShimmerDemo() {
  return (
    <div className="flex max-w-xl flex-col gap-2">
      <TextShimmer as="h2" className="font-semibold text-4xl">
        Ship faster
      </TextShimmer>
      <p className="text-muted-foreground">
        Components, themes and motion that follow your tokens.
      </p>
    </div>
  );
}
