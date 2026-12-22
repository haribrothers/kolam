import { CardDescription, CardHeader, CardTitle } from "../card";
import { FlipCard } from ".";

const front = (
  <CardHeader>
    <CardTitle>What is a pulli?</CardTitle>
    <CardDescription>Turn the card for the answer.</CardDescription>
  </CardHeader>
);
const back = (
  <CardHeader>
    <CardTitle>A dot</CardTitle>
    <CardDescription>The grid of dots a kolam's line winds round.</CardDescription>
  </CardHeader>
);

/** The flip card on its front, on its back, and with its other axis. */
export function FlipCardStates() {
  return (
    <div className="grid max-w-3xl grid-cols-3 gap-6">
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">front</p>
        <FlipCard front={front} back={back} />
      </section>
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">back</p>
        <FlipCard front={front} back={back} defaultFlipped />
      </section>
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">axis: x, back</p>
        <FlipCard front={front} back={back} axis="x" defaultFlipped />
      </section>
    </div>
  );
}
