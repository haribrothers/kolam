import { pickPrimitive } from "../primitives";
import { Progress as BaseUiProgress } from "./base-ui";
import { Progress as RadixProgress } from "./radix";

export type { ProgressProps } from "./styles";

/** Both implementations, for tests that run once per primitive. */
export const implementations = { "base-ui": BaseUiProgress, radix: RadixProgress } as const;

/** The implementation the surrounding PrimitivesProvider picks; demos import this. */
export const Progress = pickPrimitive(implementations);
