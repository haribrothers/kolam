import { CardDescription, CardHeader, CardTitle } from "../card";
import { EdgeTrace } from ".";

/** Each style of the edge light, held still so its picture never changes. */
export function EdgeTraceStates() {
  return (
    <div data-reduced-motion="always" className="grid max-w-3xl grid-cols-3 gap-8 p-4">
      {(["beam", "electric", "star"] as const).map((style) => (
        <section key={style} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">{style}</p>
          <EdgeTrace style={style}>
            <CardHeader>
              <CardTitle>Backwater night</CardTitle>
              <CardDescription>One houseboat left for Friday.</CardDescription>
            </CardHeader>
          </EdgeTrace>
        </section>
      ))}
    </div>
  );
}
