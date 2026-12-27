import { Avatar } from "../avatar";
import { Card, CardFooter, CardHeader, CardTitle } from "../card";
import { CardDeck } from ".";

const notes = [
  {
    quote: "We cleared a month of invoices in one afternoon.",
    name: "Meera Nair",
    role: "Owner, Lotus Textiles",
  },
  {
    quote: "The first tool my father didn't ask me to explain.",
    name: "Arjun Pillai",
    role: "Pillai & Sons Hardware",
  },
  {
    quote: "Stock, orders and dues on one page. I sleep better.",
    name: "Kavya Iyer",
    role: "Buyer, Marigold Foods",
  },
  {
    quote: "Setting up three shops took less time than lunch.",
    name: "Rohan Das",
    role: "Founder, Banyan Books",
  },
  {
    quote: "Support answered before my tea went cold.",
    name: "Lakshmi Menon",
    role: "Partner, Teak & Loom",
  },
];

export function CardDeckDemo() {
  return (
    <CardDeck label="What shop owners say">
      {notes.map(({ quote, name, role }) => (
        <Card key={name} padding="lg" className="h-56 w-72 max-w-full justify-between">
          <CardHeader>
            <CardTitle className="text-lg leading-normal">“{quote}”</CardTitle>
          </CardHeader>
          <CardFooter className="gap-3">
            <Avatar name={name} aria-hidden="true" />
            <span className="flex flex-col">
              <span className="font-medium text-foreground">{name}</span>
              <span className="text-muted-foreground text-xs">{role}</span>
            </span>
          </CardFooter>
        </Card>
      ))}
    </CardDeck>
  );
}
