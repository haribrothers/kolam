import { FlapBoard } from ".";

export function FlapBoardDemo() {
  return (
    <div className="flex max-w-xl flex-col items-start gap-3">
      <p className="text-muted-foreground">Next train to the coast</p>
      <FlapBoard
        words={["MADURAI", "KOCHI 09", "CHENNAI"]}
        className="font-semibold text-4xl text-foreground"
      />
    </div>
  );
}
