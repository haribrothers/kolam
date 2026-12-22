import { CardDescription, CardHeader, CardMedia, CardTitle } from "../card";
import { FlipCard } from ".";

export function FlipCardDemo() {
  return (
    <FlipCard
      className="w-72 max-w-full"
      front={
        <>
          <CardMedia>
            <img
              src="/samples/images/mountains.webp"
              alt="Mountains at dawn"
              className="h-56 object-cover"
            />
          </CardMedia>
          <CardHeader>
            <CardTitle>Valley of Flowers</CardTitle>
            <CardDescription>Six days on foot, from ₹18,400.</CardDescription>
          </CardHeader>
        </>
      }
      back={
        <>
          <CardHeader>
            <CardTitle>Day by day</CardTitle>
          </CardHeader>
          <ol className="m-0 flex list-decimal flex-col gap-2 ps-5 text-muted-foreground">
            <li>Drive from Rishikesh to Joshimath</li>
            <li>Walk to Ghangaria along the river</li>
            <li>Two days among the flowers</li>
            <li>Climb to the lake at Hemkund</li>
          </ol>
          <a
            href="#dates"
            className="mt-auto inline-flex items-center self-start text-accent-text underline pointer-coarse:min-h-touch-min"
          >
            See the dates
          </a>
        </>
      }
    />
  );
}
