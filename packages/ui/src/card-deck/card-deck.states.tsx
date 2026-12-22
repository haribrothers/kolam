import { Card, CardDescription, CardHeader, CardTitle } from "../card";
import { CardDeck } from ".";

const cards = ["Kolam at dawn", "Boat to Kumarakom", "Tea above Munnar"].map((title) => (
  <Card key={title} className="h-32 w-44">
    <CardHeader>
      <CardTitle>{title}</CardTitle>
      <CardDescription>Three hours, with a guide.</CardDescription>
    </CardHeader>
  </Card>
));

/** The deck in a pile, in a tidy pile, as a fan and with one card. */
export function CardDeckStates() {
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-6">
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">pile</p>
        <CardDeck label="Tours" entrance="none">
          {cards}
        </CardDeck>
      </section>
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">mess: 0</p>
        <CardDeck label="Tours" entrance="none" mess={0}>
          {cards}
        </CardDeck>
      </section>
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">layout: fan</p>
        <CardDeck label="Tours" entrance="none" layout="fan">
          {cards}
        </CardDeck>
      </section>
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">one card</p>
        <CardDeck label="Tours" entrance="none">
          {cards.slice(0, 1)}
        </CardDeck>
      </section>
    </div>
  );
}
