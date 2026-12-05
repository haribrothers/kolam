import { type TypographyProps, typographyStyles } from "./styles";

/**
 * Styles headings, body text, lists, quotes and inline code written as plain elements inside it
 * (h1–h4, p, ul, ol, blockquote, code, a, small).
 */
export function Typography({ variant, className, ...props }: TypographyProps) {
  return (
    <div
      {...props}
      data-slot="typography"
      data-variant={variant ?? "default"}
      className={typographyStyles({ variant, className })}
    />
  );
}
