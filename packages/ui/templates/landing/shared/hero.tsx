import { Hero01 } from "../../../blocks/hero-01/hero-01";
import { hero } from "./content";
import { accentAction } from "./page-section";

/** The headline and the two actions, over the kolam. The product's picture follows right after. */
export function Hero() {
  return (
    <Hero01
      {...hero}
      header={false}
      className={`${accentAction} [&>section]:pb-12! max-sm:[&_[data-slot=button]]:w-64`}
    />
  );
}
