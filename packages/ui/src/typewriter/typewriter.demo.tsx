import { Typewriter } from ".";

export function TypewriterDemo() {
  return (
    <div className="flex max-w-xl flex-col gap-3">
      <Typewriter
        as="h2"
        text="Build it once. Theme it forever."
        className="font-semibold text-3xl text-foreground"
      />
      <p className="text-muted-foreground">Copy the source into your app and own every line.</p>
    </div>
  );
}
