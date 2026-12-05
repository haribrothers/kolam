import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

// 13 px medium, the label size.
export const labelStyles = tv({
  slots: {
    root: "inline-block cursor-default select-none font-medium text-[0.8125rem] text-foreground leading-5 data-[disabled]:cursor-not-allowed data-[disabled]:opacity-(--opacity-disabled)",
    required: "text-danger-text",
    optional: "font-normal text-muted-foreground",
  },
});

export interface LabelProps extends ComponentProps<"label"> {
  /** Shows a danger-coloured asterisk after the text. The control carries the requirement. */
  required?: boolean;
  /** Shows "(optional)" after the text. Mark required or optional fields in a form, not both. */
  optional?: boolean;
  /** The id of the control the label names; clicking the label focuses it. */
  htmlFor?: string;
  /** Dims the label to match a disabled control. */
  disabled?: boolean;
}
