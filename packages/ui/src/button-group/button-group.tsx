import { type ButtonGroupProps, buttonGroupStyles } from "./styles";

/** Related buttons joined into one control, or a main action with a menu. */
export function ButtonGroup({ orientation, attached, className, ...props }: ButtonGroupProps) {
  return (
    // A div with role="group" is the pattern for a set of buttons; a fieldset is for form fields.
    // biome-ignore lint/a11y/useSemanticElements: see above
    <div
      role="group"
      data-slot="button-group"
      data-orientation={orientation ?? "horizontal"}
      className={buttonGroupStyles({ orientation, attached, className })}
      {...props}
    />
  );
}
