import type { Ref, RefObject } from "react";

/** A ref callback that points the effect's own ref and the one it was given at the same element. */
export const shareRef =
  <T extends HTMLElement>(own: RefObject<T | null>, ref: Ref<T> | undefined) =>
  (node: T | null) => {
    own.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };
