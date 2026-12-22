import { Card, CardDescription, CardHeader, CardMedia, CardTitle } from "../card";
import { FocusGrid } from ".";

const plates = [
  {
    image: "fern",
    alt: "A fern unfurling in a forest",
    title: "Silent Valley",
    text: "Kerala, June",
  },
  {
    image: "shore",
    alt: "Waves on a black sand beach",
    title: "Tarkarli",
    text: "Konkan, December",
  },
  {
    image: "snow-leopard",
    alt: "A snow leopard on rocks",
    title: "Hemis",
    text: "Ladakh, February",
  },
  {
    image: "building",
    alt: "A curved building by a pool",
    title: "Still water",
    text: "Chandigarh, March",
  },
  {
    image: "tram",
    alt: "A tram on a hill street",
    title: "Pulney Hills",
    text: "Tamil Nadu, October",
  },
  { image: "mountains", alt: "Mountains at dawn", title: "Kaza", text: "Spiti, September" },
];

export function FocusGridDemo() {
  return (
    <FocusGrid className="w-full max-w-3xl">
      {plates.map(({ image, alt, title, text }) => (
        <Card key={title} href={`#${image}`}>
          <CardMedia>
            <img src={`/samples/images/${image}.webp`} alt={alt} className="h-36" />
          </CardMedia>
          <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{text}</CardDescription>
          </CardHeader>
        </Card>
      ))}
    </FocusGrid>
  );
}
