import { Badge } from "../badge";
import { Button } from "../button";
import { CardDescription, CardFooter, CardHeader, CardMedia, CardTitle } from "../card";
import { TiltCard, TiltLayer } from ".";

export function TiltCardDemo() {
  return (
    <TiltCard className="w-80 max-w-full">
      <CardMedia>
        <img src="/samples/images/room.webp" alt="A living room with a sofa" className="h-52" />
      </CardMedia>
      <TiltLayer depth={60} className="-mt-9 self-start">
        <Badge variant="accent">New this week</Badge>
      </TiltLayer>
      <CardHeader>
        <CardTitle>Teak lounge set</CardTitle>
        <CardDescription>Three seats and a side table, oiled by hand.</CardDescription>
      </CardHeader>
      <CardFooter className="justify-between">
        <span className="font-semibold text-foreground text-lg">₹48,500</span>
        <Button size="sm">Add to cart</Button>
      </CardFooter>
    </TiltCard>
  );
}
