/** Both primitive implementations of a core component, so one test suite runs against each. */
export const primitiveNames = ["base-ui", "radix"] as const;
export type PrimitiveName = (typeof primitiveNames)[number];

export type PrimitiveImplementations<T> = Readonly<Record<PrimitiveName, T>>;

/** `describe.each` rows: `[name, implementation]` for every primitive. */
export function eachPrimitive<T>(
  implementations: PrimitiveImplementations<T>,
): [PrimitiveName, T][] {
  return primitiveNames.map((name) => [name, implementations[name]]);
}
