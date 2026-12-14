"use client";

import { Button } from "@internal/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@internal/ui/components/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@internal/ui/components/table";
import { type CSSProperties, useState } from "react";
import { PlayIcon } from "@/components/site/icons";
import { type MotionSchemeRow, schemeStageCaption } from "@/lib/motion-docs";

/**
 * The Motion schemes table and its stage. Play opens the real dialog inside the stage, with the
 * scheme's tokens set on the stage alone, so it opens with that scheme's timing and easing while
 * the rest of the page keeps the site's own.
 */
export function MotionSchemesPlayer({ rows }: { rows: MotionSchemeRow[] }) {
  const [current, setCurrent] = useState<MotionSchemeRow["name"]>("standard");
  // Each Play opens the dialog again, from closed, so the same scheme can be replayed.
  const [plays, setPlays] = useState(0);
  const [stage, setStage] = useState<HTMLElement | null>(null);
  const row = rows.find((candidate) => candidate.name === current) ?? rows[0];
  if (!row) return null;
  const caption = schemeStageCaption(row);

  return (
    // Beside the table when the column is wide enough, below it otherwise.
    <div className="not-prose @container my-6">
      <div className="grid items-stretch gap-4 @4xl:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)]">
        <Table aria-label="Motion schemes">
          <TableHeader>
            <TableRow>
              <TableHead>Scheme</TableHead>
              <TableHead className="hidden @xl:table-cell">fast · base · slow · slower</TableHead>
              <TableHead className="hidden @xl:table-cell">Enter easing</TableHead>
              <TableHead>
                <span className="sr-only">Play</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((scheme) => (
              <TableRow
                key={scheme.name}
                data-scheme={scheme.name}
                data-current={scheme.name === current ? "" : undefined}
                className="data-current:bg-accent-subtle"
              >
                <TableCell className="min-w-36 whitespace-normal py-2.5 align-top">
                  <span className="flex flex-col gap-0.5">
                    <span className="font-medium font-mono text-xs">{scheme.name}</span>
                    <span className="text-muted-foreground text-xs">{scheme.usage}</span>
                    {/* On a narrow column the timing sits under the name. */}
                    <span className="font-mono text-muted-foreground text-xs @xl:hidden">
                      {scheme.durations.join(" · ")} ms · {scheme.enterEasing}
                    </span>
                  </span>
                </TableCell>
                <TableCell className="hidden @xl:table-cell whitespace-nowrap py-2.5 align-top font-mono text-muted-foreground text-xs">
                  {scheme.durations.join(" · ")} ms
                </TableCell>
                <TableCell className="hidden @xl:table-cell whitespace-nowrap py-2.5 align-top font-mono text-muted-foreground text-xs">
                  {scheme.enterEasing}
                </TableCell>
                <TableCell className="py-2.5 text-end align-top">
                  <Button
                    size="sm"
                    variant="outline"
                    startIcon={<PlayIcon className="size-3" />}
                    aria-label={`Play ${scheme.name}`}
                    onClick={() => {
                      setCurrent(scheme.name);
                      setPlays((count) => count + 1);
                    }}
                  >
                    Play
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        <figure
          className="flex flex-col overflow-hidden rounded-card border border-border"
          aria-label="Scheme preview"
        >
          <div
            ref={setStage}
            data-testid="scheme-stage"
            data-scheme={row.name}
            style={row.declarations as CSSProperties}
            // A picture of the dialog: nothing in it takes focus, so Play keeps focus where it is.
            inert
            className="relative min-h-60 flex-1 overflow-hidden bg-inset-ground"
          >
            {stage ? (
              <Dialog
                key={plays}
                open
                size="sm"
                adaptive="dialog"
                container={stage}
                onOpenChange={() => {}}
              >
                <DialogContent className="max-h-none max-w-64" closeButton={false}>
                  <DialogHeader>
                    <DialogTitle>Delete project?</DialogTitle>
                    <DialogDescription>
                      kolam-turmeric and its 4 themes will be removed.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter className="flex-row justify-end">
                    <Button size="sm" variant="outline">
                      Cancel
                    </Button>
                    <Button size="sm" variant="destructive">
                      Delete
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            ) : null}
          </div>
          <figcaption
            className="flex justify-between gap-3 border-border border-t px-3.5 py-2.5 font-mono text-xs"
            data-testid="scheme-caption"
            aria-live="polite"
          >
            <span>{caption.scheme}</span>
            <span className="text-muted-foreground">{caption.timing}</span>
          </figcaption>
        </figure>
      </div>
    </div>
  );
}
