/** Both primitive implementations of a core component, so one test suite runs against each. */
export const primitiveNames = ["base-ui", "radix"] as const;
export type PrimitiveName = (typeof primitiveNames)[number];

/** Base UI is always there; Radix is missing for the Base UI-only items. */
export type PrimitiveImplementations<T> = Readonly<{ "base-ui": T; radix?: T }>;

/** `describe.each` rows: `[name, implementation]` for every primitive the component has. */
export function eachPrimitive<T>(
  implementations: PrimitiveImplementations<T>,
): [PrimitiveName, T][] {
  return primitiveNames.flatMap((name) => {
    const implementation = implementations[name];
    return implementation === undefined ? [] : [[name, implementation] as [PrimitiveName, T]];
  });
}
