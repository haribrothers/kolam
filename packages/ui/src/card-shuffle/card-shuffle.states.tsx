import { Card, CardDescription, CardHeader, CardTitle } from "../card";
import { CardShuffle } from ".";

const cards = ["Draw the dots", "Turn the line", "Close the loop"].map((title) => (
  <Card key={title} className="h-32 w-44">
    <CardHeader>
      <CardTitle>{title}</CardTitle>
      <CardDescription>Ten minutes, with rice flour.</CardDescription>
    </CardHeader>
  </Card>
));

/** The stack as it stands, stacked straight up, and with one card. */
export function CardShuffleStates() {
  return (
    <div className="grid max-w-3xl grid-cols-3 gap-6">
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">default</p>
        <CardShuffle label="Lessons" interval={10000}>
          {cards}
        </CardShuffle>
      </section>
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">stacked-ledger</p>
        <CardShuffle label="Lessons" preset="stacked-ledger" interval={10000}>
          {cards}
        </CardShuffle>
      </section>
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">one card</p>
        <CardShuffle label="Lessons">{cards.slice(0, 1)}</CardShuffle>
      </section>
    </div>
  );
}
