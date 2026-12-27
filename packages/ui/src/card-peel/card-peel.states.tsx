import { CardDescription, CardHeader, CardTitle } from "../card";
import { CardPeel } from ".";

function Body() {
  return (
    <CardHeader className="pb-12">
      <CardTitle>First flush, 250 g</CardTitle>
      <CardDescription>Picked in March above Munnar.</CardDescription>
    </CardHeader>
  );
}

/** The card at each corner. Press Peel on one to keep it open. */
export function CardPeelStates() {
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-6">
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">corner: end</p>
        <CardPeel under="−20%" size={96}>
          <Body />
        </CardPeel>
      </section>
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">corner: start</p>
        <CardPeel under="−20%" size={96} corner="start">
          <Body />
        </CardPeel>
      </section>
    </div>
  );
}
