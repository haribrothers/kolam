import { TextDecode } from ".";

export function TextDecodeDemo() {
  return (
    <div className="flex max-w-xl flex-col gap-3">
      <TextDecode
        as="h2"
        text="Theme published"
        trigger="click"
        className="font-semibold text-4xl text-foreground tracking-tight"
      />
      <p className="text-muted-foreground">
        Every project that uses it has the new colours. Press the headline to decode it again.
      </p>
    </div>
  );
}
