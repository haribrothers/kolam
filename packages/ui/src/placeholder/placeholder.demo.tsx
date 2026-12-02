import { Placeholder } from ".";

export function PlaceholderDemo() {
  return (
    <div className="flex flex-col gap-(--space-4)">
      <Placeholder title="Chart goes here">
        Revenue by month will appear once data arrives.
      </Placeholder>
      <Placeholder title="Empty slot" tone="dashed" />
    </div>
  );
}
