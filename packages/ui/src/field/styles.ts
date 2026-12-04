import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";

export const fieldStyles = tv({
  slots: {
    root: "flex min-w-0 flex-col gap-1.5",
    label: "",
    control: "flex min-w-0 flex-col gap-1.5",
    meta: "flex items-start justify-between gap-3",
    description: "text-muted-foreground text-xs leading-4",
    counter: "ms-auto shrink-0 text-muted-foreground text-xs tabular-nums leading-4",
    error:
      "flex items-center gap-1 text-danger-text text-xs leading-4 [&_svg]:size-icon-sm [&_svg]:shrink-0",
  },
  variants: {
    orientation: {
      vertical: {},
      // Label on the left from 640 px; stacked below that.
      horizontal: {
        root: "sm:grid sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)] sm:items-start sm:gap-x-4",
        // One line as tall as the control, so the label text centres on it.
        label: "sm:leading-(--control-h)",
      },
    },
  },
  defaultVariants: { orientation: "vertical" },
});

export interface FieldProps extends Omit<ComponentProps<"div">, "children"> {
  /** Names the control. */
  label: ReactNode;
  /** Help text below the control, linked with aria-describedby. */
  description?: ReactNode;
  /**
   * The error to show. It appears once the person has left the field (or submitted the form), not
   * while they type, and sets aria-invalid on the control.
   */
  error?: ReactNode;
  /** Marks the label with an asterisk and the control with aria-required. */
  required?: boolean;
  orientation?: "vertical" | "horizontal";
  /** One control, such as an Input. A maxLength on it adds a character counter. */
  children?: ReactNode;
}

/** The props Field sets on its control. */
export interface FieldControlProps {
  id?: string;
  disabled?: boolean;
  maxLength?: number;
  value?: unknown;
  defaultValue?: unknown;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false" | "grammar" | "spelling";
  "aria-required"?: boolean | "true" | "false";
}
