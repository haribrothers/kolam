import { Placeholder } from ".";

/** Every state on the placeholder's sheet: neutral and dashed, with and without a body. */
export function PlaceholderStates() {
  return (
    <div className="grid max-w-xl grid-cols-2 gap-4">
      <div className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">neutral</p>
        <Placeholder title="Chart goes here">
          Revenue by month will appear once data arrives.
        </Placeholder>
      </div>
      <div className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">dashed</p>
        <Placeholder title="Empty slot" tone="dashed" />
      </div>
    </div>
  );
}
