import { Badge } from "@internal/ui/components/badge";
import type { CSSProperties, ReactNode } from "react";
import {
  indicLineHeight,
  type Picks,
  roleNames,
  type Sample,
  type ScaleRow,
  scaleSize,
} from "@/lib/type-page";
import { sampleText } from "@/lib/type-samples";
import { headingStyle, roleFont } from "./specimen";

/** A panel of the stage: a title and a line about it, over its content. */
export function StagePanel({
  id,
  title,
  note,
  children,
  testId,
}: {
  id: string;
  title: string;
  note: ReactNode;
  children: ReactNode;
  testId?: string;
}) {
  return (
    <section
      aria-labelledby={id}
      data-testid={testId}
      className="overflow-hidden rounded-card border border-border bg-surface"
    >
      <div className="flex flex-col gap-1 border-border border-b px-5 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4 sm:px-6">
        <h2 id={id} className="font-sans font-semibold text-base">
          {title}
        </h2>
        <p className="font-sans text-muted-foreground text-sm">{note}</p>
      </div>
      {children}
    </section>
  );
}

/** A row's sample style: its token's size, line height, weight and tracking. */
function rowStyle(row: ScaleRow, picks: Picks, sample: Sample): CSSProperties {
  const indic = sample !== "en" && row.role !== "code";
  const style: CSSProperties = {
    fontSize: row.fontSize,
    lineHeight: indic ? indicLineHeight(row) : row.lineHeight,
    fontWeight: row.fontWeight,
    ...(row.letterSpacing && !indic ? { letterSpacing: row.letterSpacing } : {}),
  };
  return row.role === "heading" ? { ...style, ...headingStyle(picks.heading) } : style;
}

/** Every type token with its size, line height, weight, role and a sample in its font. */
export function TypeScale({
  rows,
  picks,
  sample,
}: {
  rows: readonly ScaleRow[];
  picks: Picks;
  sample: Sample;
}) {
  const text = sampleText[sample];
  return (
    <StagePanel
      id="type-scale"
      title="Type scale"
      testId="type-scale"
      note={
        <>
          {rows.length} steps. Headings use <code className="font-mono">--font-heading</code>, text{" "}
          <code className="font-mono">--font-sans</code>, code{" "}
          <code className="font-mono">--font-mono</code>.
        </>
      }
    >
      <table className="w-full border-collapse">
        <caption className="sr-only">The type tokens and a sample of each</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Token</th>
            <th scope="col">Size, line height and weight</th>
            <th scope="col">Font</th>
            <th scope="col">Sample</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={row.name}
              data-token={row.name}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-2 border-border border-t px-5 py-3.5 first:border-t-0 sm:px-6 md:table-row md:p-0"
            >
              <th
                scope="row"
                className="whitespace-nowrap text-start font-mono font-normal text-sm md:w-32 md:py-3.5 md:ps-6"
              >
                .{row.name}
              </th>
              <td className="whitespace-nowrap text-end font-mono text-muted-foreground text-xs md:w-36 md:py-3.5 md:text-start">
                {scaleSize(row)} · {row.fontWeight}
                <span className="md:hidden"> · {roleNames[row.role]}</span>
              </td>
              <td className="hidden md:table-cell md:w-24 md:py-3.5">
                <Badge variant="outline" size="sm">
                  {roleNames[row.role]}
                </Badge>
              </td>
              <td
                lang={row.role === "code" ? "en" : sample}
                data-tight={Number.parseFloat(String(row.lineHeight)) < 1.4 ? "" : undefined}
                className={`col-span-full min-w-0 text-foreground md:py-3.5 md:pe-6 ${roleFont[row.role]}`}
                style={rowStyle(row, picks, sample)}
              >
                {text.scale[index] ?? text.scale.at(-1)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </StagePanel>
  );
}
