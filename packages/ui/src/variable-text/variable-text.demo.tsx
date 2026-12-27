import { VariableText } from ".";

export function VariableTextDemo() {
  return (
    <div className="flex max-w-xl flex-col gap-3">
      <VariableText as="h2" className="text-5xl text-foreground tracking-tight">
        Soft landing
      </VariableText>
      <p className="text-muted-foreground">The letters lean on the pointer as it passes.</p>
    </div>
  );
}
