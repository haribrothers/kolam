// What the form controls' default examples share: the Field options the docs preview tunes on
// them, a way to show a Field's error at once, and the Field their playgrounds sit in.
import { type ReactNode, useEffect, useRef } from "react";
import { Field, type FieldProps } from "../src/field";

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

/**
 * A form control's playground: the one control in a Field with the Field options the docs
 * preview sets, its description and error in the example's own words.
 */
export function PlaygroundField({
  label,
  description,
  error,
  options,
  className = "max-w-sm",
  children,
}: {
  label: string;
  description: string;
  error: string;
  options: FieldDemoOptions;
  className?: string;
  children: ReactNode;
}) {
  const ref = useLeftField<HTMLDivElement>(options.error ?? false);
  return (
    <div ref={ref} className={`flex w-full flex-col ${className}`}>
      <Field
        label={label}
        labelPlacement={options.labelPlacement ?? "above"}
        required={options.required ?? false}
        description={(options.description ?? true) ? description : undefined}
        error={options.error ? error : undefined}
      >
        {children}
      </Field>
    </div>
  );
}
