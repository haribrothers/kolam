import { TextDrop } from ".";

export function TextDropDemo() {
  return (
    <TextDrop
      as="h2"
      text="Launch day"
      grab
      className="max-w-xl font-bold text-5xl text-foreground tracking-tight"
    />
  );
}
