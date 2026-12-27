import { WordCycle } from ".";

export function WordCycleDemo() {
  return (
    <div className="flex max-w-xl flex-col gap-3">
      <h2 className="font-semibold text-4xl text-foreground tracking-tight">
        Make releases{" "}
        <WordCycle words={["faster", "calmer", "yours"]} className="text-accent-text" />
      </h2>
      <p className="text-muted-foreground">Rest the pointer on the word to hold it.</p>
    </div>
  );
}
