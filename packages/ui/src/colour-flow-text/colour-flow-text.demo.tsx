import { ColourFlowText } from ".";

export function ColourFlowTextDemo() {
  return (
    <div className="flex max-w-xl flex-col gap-3">
      <h2 className="font-semibold text-4xl text-foreground tracking-tight">
        Quiet tools, <ColourFlowText>vivid work</ColourFlowText>
      </h2>
      <p className="text-muted-foreground">One phrase in colour is enough for a page.</p>
    </div>
  );
}
