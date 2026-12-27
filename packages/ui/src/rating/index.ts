import { pickPrimitive } from "../primitives";
import { Rating as BaseUiRating } from "./base-ui";
import { Rating as RadixRating } from "./radix";

export type { RatingProps } from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": BaseUiRating, radix: RadixRating } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const Rating = pickPrimitive(implementations);
