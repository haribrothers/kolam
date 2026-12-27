import { LayeredText } from ".";

export function LayeredTextDemo() {
  return (
    <div className="flex max-w-xl flex-col gap-3">
      <h2 className="font-bold text-7xl text-foreground tracking-tight">
        <LayeredText>Kolam</LayeredText>
      </h2>
      <p className="text-muted-foreground">Move the pointer over the word to see its sides.</p>
    </div>
  );
}
