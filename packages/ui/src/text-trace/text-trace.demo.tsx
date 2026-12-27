import { TextTrace } from ".";

export function TextTraceDemo() {
  return (
    <div className="flex max-w-xl flex-col gap-3">
      <TextTrace
        as="h2"
        text="Drawn by hand"
        trigger="hover"
        line="dashed"
        thickness={1}
        className="font-bold text-5xl text-foreground tracking-tight"
      />
      <p className="text-muted-foreground">Move along the headline to see how it is drawn.</p>
    </div>
  );
}
