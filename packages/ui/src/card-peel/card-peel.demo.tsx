import { CardDescription, CardHeader, CardMedia, CardTitle } from "../card";
import { CardPeel } from ".";

export function CardPeelDemo() {
  return (
    <CardPeel
      size={132}
      className="w-80 max-w-full"
      peelLabel="Peel back the offer"
      under={
        <span className="flex flex-col">
          <strong className="font-semibold text-accent-text text-xl">−20%</strong>
          with TEA20
        </span>
      }
    >
      <CardMedia>
        <img src="/samples/images/fern.webp" alt="A fern unfurling in a forest" className="h-44" />
      </CardMedia>
      <CardHeader className="pe-16 pb-14">
        <CardTitle>First flush, 250 g</CardTitle>
        <CardDescription>Picked in March above Munnar.</CardDescription>
      </CardHeader>
    </CardPeel>
  );
}
