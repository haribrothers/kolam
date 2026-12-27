import { Button } from "../button";
import { FoilCard } from ".";

export function FoilCardDemo() {
  return (
    <FoilCard
      name="Anjali Rao"
      role="Design engineer"
      handle="@anjali"
      status="Available"
      badge="Kolam Summit"
      number="KS 0417"
      portrait="/samples/images/portrait.webp"
      art="/samples/images/aurora.webp"
      action={<Button size="lg">Contact Anjali</Button>}
    />
  );
}
