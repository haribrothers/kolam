import type { ReactNode } from "react";
import { Typography } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** Every state on the Typography sheet: the heading scale, body text and prose. */
export function TypographyStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="scale">
        <Typography>
          <h1>Heading 1</h1>
          <h2>Heading 2</h2>
          <h3>Heading 3</h3>
          <h4>Heading 4</h4>
        </Typography>
      </Panel>
      <Panel label="body">
        <Typography>
          <p className="lead">A lead paragraph sets up the page in one or two sentences.</p>
          <p>
            Body text is 15 px on a 1.6 line height, with <code>inline code</code> and{" "}
            <a href="#links">links</a>.
          </p>
          <blockquote>Quotes sit on a thin rule.</blockquote>
          <ul>
            <li>Lists keep their markers.</li>
          </ul>
          <p>
            <small>Small text is 13 px.</small>
          </p>
        </Typography>
      </Panel>
      <Panel label="prose">
        <Typography variant="prose">
          <h3>Why the kit is flat</h3>
          <p>
            Flat cards keep dense screens calm. One border and no shadow give every panel the same
            weight, so the content decides what stands out.
          </p>
        </Typography>
      </Panel>
    </div>
  );
}
