"use client";

import { Label as LabelPrimitive } from "radix-ui";
import { type LabelProps, labelStyles } from "./styles";

/** Names a control; clicking it focuses the control. */
export function Label({
  required = false,
  optional = false,
  disabled = false,
  className,
  children,
  ...props
}: LabelProps) {
  const styles = labelStyles();
  return (
    <LabelPrimitive.Root
      data-slot="label"
      data-disabled={disabled ? "" : undefined}
      className={styles.root({ className })}
      {...props}
    >
      {children}
      {required ? (
        <>
          {" "}
          <span aria-hidden="true" className={styles.required()}>
            *
          </span>
        </>
      ) : null}
      {optional && !required ? (
        <>
          {" "}
          <span className={styles.optional()}>(optional)</span>
        </>
      ) : null}
    </LabelPrimitive.Root>
  );
}
