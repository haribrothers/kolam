import { Button } from "../button";
import { CardToDialog } from ".";

const homestays = [
  {
    image: "shore",
    alt: "Waves on a black sand beach",
    title: "Casuarina House",
    place: "Tarkarli · from ₹3,200 a night",
    about:
      "Four rooms behind the trees, two minutes from the water. Sunil cooks what the boats bring in; tell him by noon if you would rather have it without fish.",
    facts: [
      "Breakfast and dinner",
      "Snorkelling from October to May",
      "No lift; two rooms downstairs",
    ],
  },
  {
    image: "mountains",
    alt: "Mountains at dawn",
    title: "Apple Loft",
    place: "Kalpa · from ₹2,600 a night",
    about:
      "The top floor of a wooden house among apple trees, with the Kinner Kailash across the valley. The road is steep, so pack light.",
    facts: ["Heated beds", "Apples in September", "Taxi from Reckong Peo, 30 minutes"],
  },
];

export function CardToDialogDemo() {
  return (
    <div className="grid w-full max-w-2xl gap-5 sm:grid-cols-2">
      {homestays.map(({ image, alt, title, place, about, facts }) => (
        <CardToDialog
          key={title}
          title={title}
          description={place}
          media={<img src={`/samples/images/${image}.webp`} alt={alt} className="aspect-16/10" />}
          actions={<Button>Ask for dates</Button>}
        >
          <p className="m-0">{about}</p>
          <ul className="mt-3 mb-0 flex list-disc flex-col gap-1 ps-5 text-muted-foreground">
            {facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </CardToDialog>
      ))}
    </div>
  );
}
