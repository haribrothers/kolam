import { JaliLight } from ".";

export function JaliLightDemo() {
  return (
    <JaliLight className="flex h-72 max-w-3xl items-center justify-center rounded-card border border-border bg-background p-8 text-center">
      <div data-quiet="" className="flex flex-col items-center gap-2">
        <h2 className="font-semibold text-3xl text-foreground">Rooms round a courtyard</h2>
        <p className="max-w-sm text-muted-foreground">Built in 1780, quiet ever since.</p>
      </div>
    </JaliLight>
  );
}
