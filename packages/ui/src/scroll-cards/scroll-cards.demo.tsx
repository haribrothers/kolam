import { ScrollCards } from ".";

const nights = [
  ["Pine cabin", "Two rooms and a stove, an hour past the last road.", "aurora"],
  ["Teak house", "A garden room that opens to the rain.", "room"],
  ["Cliff cottage", "The path to the beach starts at the door.", "cliffs"],
];

export function ScrollCardsDemo() {
  return (
    <ScrollCards className="mx-auto max-w-xl">
      {nights.map(([name, text, photo]) => (
        <div key={name}>
          <img
            src={`/samples/images/${photo}.webp`}
            alt=""
            className="block h-48 w-full object-cover"
          />
          <div className="p-5">
            <p className="m-0 font-semibold text-foreground text-lg">{name}</p>
            <p className="m-0 mt-1 text-muted-foreground">{text}</p>
          </div>
        </div>
      ))}
    </ScrollCards>
  );
}
