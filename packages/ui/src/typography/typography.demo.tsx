"use client";

import { Typography, type TypographyProps } from ".";

export function TypographyDemo(preview: Partial<TypographyProps>) {
  return (
    <div className="flex flex-col gap-12">
      <Typography data-testid="scale" {...preview}>
        <h1>Heading 1</h1>
        <h2>Heading 2</h2>
        <h3>Heading 3</h3>
        <h4>Heading 4</h4>
        <p className="lead">A lead paragraph sets up the page in one or two sentences.</p>
        <p>
          Body text is 15 px on a 1.6 line height, with <code>inline code</code> and{" "}
          <a href="#links">links</a>.
        </p>
        <blockquote>Quotes sit on a thin rule.</blockquote>
        <ul>
          <li>Lists keep their markers.</li>
          <li>Items sit close together.</li>
        </ul>
        <p>
          <small>Small text is 13 px.</small>
        </p>
      </Typography>
      <Typography variant="prose" data-testid="prose">
        <h2>Why the kit is flat</h2>
        <p data-testid="prose-body">
          Flat cards keep dense screens calm. One border and no shadow give every panel the same
          weight, so the content decides what stands out. When a product wants more depth, the inset
          style swaps the borders for soft panels on a tinted ground, and every component follows
          without extra styles. Long paragraphs like this one keep their lines short, so the eye
          finds the start of the next line without hunting for it.
        </p>
        <p>
          The same rule holds for documentation, changelogs and help pages: comfortable lines, a
          steady rhythm between paragraphs, and headings with room above them.
        </p>
      </Typography>
    </div>
  );
}
