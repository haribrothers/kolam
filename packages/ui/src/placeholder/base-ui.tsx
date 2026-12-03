"use client";

import { Separator } from "@base-ui/react/separator";
import { useId } from "react";
import { type PlaceholderProps, placeholderStyles } from "./styles";

export function Placeholder({ title, tone, className, children, ...props }: PlaceholderProps) {
  const titleId = useId();
  const styles = placeholderStyles({ tone });
  return (
    <div role="note" aria-labelledby={titleId} className={styles.root({ className })} {...props}>
      <p id={titleId} className={styles.title()}>
        {title}
      </p>
      <Separator className={styles.separator()} />
      {children ? <div className={styles.body()}>{children}</div> : null}
    </div>
  );
}
