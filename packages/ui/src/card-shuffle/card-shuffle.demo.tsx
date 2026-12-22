import { Badge } from "../badge";
import { Card, CardDescription, CardHeader, CardMedia, CardTitle } from "../card";
import { CardShuffle } from ".";

const journeys = [
  {
    image: "shore",
    alt: "Waves on a black sand beach",
    title: "Konkan by the slow train",
    text: "Five nights, sea on one side all the way.",
    tag: "₹12,900",
  },
  {
    image: "mountains",
    alt: "Mountains at dawn",
    title: "First light over Spiti",
    text: "Eight days among monasteries and snow.",
    tag: "₹31,400",
  },
  {
    image: "tram",
    alt: "A tram on a hill street",
    title: "Hill towns by tram",
    text: "Three days of trams, tea and old books.",
    tag: "₹7,600",
  },
  {
    image: "cliffs",
    alt: "A walker on sea cliffs",
    title: "Varkala on foot",
    text: "Two days along the cliff path.",
    tag: "₹5,200",
  },
];

export function CardShuffleDemo() {
  return (
    <CardShuffle label="This month's journeys">
      {journeys.map(({ image, alt, title, text, tag }) => (
        <Card key={title} className="w-72 max-w-full">
          <CardMedia>
            <img src={`/samples/images/${image}.webp`} alt={alt} className="h-40" />
          </CardMedia>
          <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{text}</CardDescription>
          </CardHeader>
          <Badge variant="accent" className="self-start">
            {tag}
          </Badge>
        </Card>
      ))}
    </CardShuffle>
  );
}
