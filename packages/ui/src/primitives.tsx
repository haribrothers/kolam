"use client";

import { type ComponentType, createContext, type ReactNode, useContext } from "react";

export type Primitives = "base-ui" | "radix";

const PrimitivesContext = createContext<Primitives>("base-ui");

/** Chooses which primitive implementation the components below it render (previews and tests). */
export function PrimitivesProvider({
  value,
  children,
}: {
  value: Primitives;
  children: ReactNode;
}) {
  return <PrimitivesContext value={value}>{children}</PrimitivesContext>;
}

export function usePrimitives(): Primitives {
  return useContext(PrimitivesContext);
}

/**
 * A component that renders the implementation for the primitives chosen by the provider. Base UI
 * is required; an item without a Radix variant renders its Base UI file under Radix, as the CLI
 * installs it.
 */
export function pickPrimitive<P extends object>(
  implementations: Readonly<{ "base-ui": ComponentType<P>; radix?: ComponentType<P> }>,
): ComponentType<P> {
  function Picked(props: P) {
    const Implementation = implementations[usePrimitives()] ?? implementations["base-ui"];
    return <Implementation {...props} />;
  }
  return Picked;
}
