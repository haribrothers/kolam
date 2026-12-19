import { ContourLines } from ".";

export function ContourLinesDemo() {
  return (
    <ContourLines className="flex h-72 max-w-3xl items-center justify-center rounded-card border border-border bg-background p-8 text-center">
      <div data-quiet="" className="flex flex-col items-center gap-2">
        <h2 className="font-semibold text-3xl text-foreground">Forty trails, one map</h2>
        <p className="max-w-sm text-muted-foreground">
          Every path in the Nilgiris, walked and measured.
        </p>
      </div>
    </ContourLines>
  );
}
