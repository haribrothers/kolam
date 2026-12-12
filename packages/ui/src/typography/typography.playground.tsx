"use client";

import { Typography, type TypographyProps } from ".";

/** One Typography with exactly the props the docs preview sets. */
export function TypographyPlayground(props: Partial<TypographyProps>) {
  return (
    <Typography {...props}>
      <h2>Release notes</h2>
      <p className="lead">A lead paragraph sets up the page in one or two sentences.</p>
      <p>
        Body text is 15 px on a 1.6 line height, with <code>inline code</code> and{" "}
        <a href="#links">links</a>.
      </p>
      <blockquote>Quotes sit on a thin rule.</blockquote>
    </Typography>
  );
}
