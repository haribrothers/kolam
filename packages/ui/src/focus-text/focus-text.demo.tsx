import { FocusText } from ".";

export function FocusTextDemo() {
  return (
    <div className="flex max-w-xl flex-col gap-3">
      <FocusText
        as="h2"
        text="Design with full attention"
        frame
        loop
        className="font-semibold text-4xl text-foreground tracking-tight"
      />
      <p className="text-muted-foreground">One decision at a time, made once and made well.</p>
    </div>
  );
}
