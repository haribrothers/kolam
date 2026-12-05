import { type LabelProps, labelStyles } from "./styles";

/**
 * Names a control; clicking it focuses the control. Base UI has no standalone label (its
 * Field.Label lives inside a Field), so this is a native label element.
 */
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
    // biome-ignore lint/a11y/noLabelWithoutControl: the control is linked with htmlFor
    <label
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
    </label>
  );
}
