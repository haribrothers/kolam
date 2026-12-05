import { Separator as BaseSeparator } from "@base-ui/react/separator";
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
    const lines = (
      <>
        <span aria-hidden="true" className={styles.line()} />
        <span className={styles.label()}>{label}</span>
        <span aria-hidden="true" className={styles.line()} />
      </>
    );
    return decorative ? (
      <div
        {...props}
        role="none"
        data-slot="separator"
        data-orientation="horizontal"
        className={styles.labelled({ className })}
      >
        {lines}
      </div>
    ) : (
      <BaseSeparator
        {...props}
        aria-label={label}
        data-slot="separator"
        orientation="horizontal"
        className={styles.labelled({ className })}
      >
        {lines}
      </BaseSeparator>
    );
  }
  return decorative ? (
    <div
      {...props}
      role="none"
      data-slot="separator"
      data-orientation={orientation}
      className={styles.root({ className })}
    />
  ) : (
    <BaseSeparator
      {...props}
      data-slot="separator"
      orientation={orientation}
      className={styles.root({ className })}
    />
  );
}
