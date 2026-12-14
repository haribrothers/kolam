import type { ComponentProps } from "react";
import { Placeholder } from ".";

export function PlaceholderDemo(preview: Partial<ComponentProps<typeof Placeholder>>) {
  return (
    <div className="flex flex-col gap-(--space-4)">
      <Placeholder title="Chart goes here" {...preview}>
        Revenue by month will appear once data arrives.
      </Placeholder>
      <Placeholder title="Empty slot" tone="dashed" />
    </div>
  );
}
