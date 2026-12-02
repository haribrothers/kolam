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

/** A component that renders the implementation for the primitives chosen by the provider. */
export function pickPrimitive<P extends object>(
  implementations: Readonly<Record<Primitives, ComponentType<P>>>,
): ComponentType<P> {
  function Picked(props: P) {
    const Implementation = implementations[usePrimitives()];
    return <Implementation {...props} />;
  }
  return Picked;
}
