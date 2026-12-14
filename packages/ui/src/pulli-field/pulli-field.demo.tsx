import { PulliField } from ".";

export function PulliFieldDemo() {
  return (
    <PulliField className="flex h-72 max-w-3xl flex-col items-center justify-center gap-2 rounded-card border border-border bg-background p-8 text-center">
      <h2 className="font-semibold text-3xl text-foreground">Ship faster</h2>
      <p className="max-w-sm text-muted-foreground">
        Components, themes and motion that follow your tokens.
      </p>
    </PulliField>
  );
}
