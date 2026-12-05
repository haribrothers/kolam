import { Separator as RadixSeparator } from "radix-ui";
import { type SeparatorProps, separatorStyles } from "./styles";

const styles = separatorStyles();

/** A line that divides content. Decorative by default; `decorative={false}` makes it a separator. */
export function Separator({
  orientation = "horizontal",
  decorative = true,
  label,
  className,
  ...props
}: SeparatorProps) {
  if (label) {
    return (
      <RadixSeparator.Root
        {...props}
        decorative={decorative}
        aria-label={decorative ? undefined : label}
        data-slot="separator"
        orientation="horizontal"
        className={styles.labelled({ className })}
      >
        <span aria-hidden="true" className={styles.line()} />
        <span className={styles.label()}>{label}</span>
        <span aria-hidden="true" className={styles.line()} />
      </RadixSeparator.Root>
    );
  }
  return (
    <RadixSeparator.Root
      {...props}
      decorative={decorative}
      data-slot="separator"
      orientation={orientation}
      className={styles.root({ className })}
    />
  );
}
