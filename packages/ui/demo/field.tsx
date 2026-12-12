// What the form controls' default examples share: the Field options the docs preview tunes on
// them, and a way to show a Field's error at once.
import { useEffect, useRef } from "react";
import type { FieldProps } from "../src/field";

/** The Field options a form control's default example takes from the docs preview. */
export interface FieldDemoOptions {
  labelPlacement?: FieldProps["labelPlacement"];
  required?: boolean;
  description?: boolean;
  error?: boolean;
}

/**
 * A ref for the box around a Field: once `left` is true, the Field shows its error as it would
 * after the person has left the control. Field waits for that blur before it shows an error.
 */
export function useLeftField<T extends HTMLElement>(left: boolean) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!left) return;
    ref.current
      ?.querySelector("input:not([type=hidden]), textarea, select, button")
      ?.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
  }, [left]);
  return ref;
}
