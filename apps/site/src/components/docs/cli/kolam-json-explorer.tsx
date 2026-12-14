"use client";

import { Button } from "@internal/ui/components/button";
import { Card } from "@internal/ui/components/card";
import { CopyButton } from "@internal/ui/components/copy-button";
import { InputGroup } from "@internal/ui/components/input-group";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@internal/ui/components/table";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SearchIcon } from "@/components/site/icons";
import { proseLink } from "@/components/site/styles";
import type { OptionRow } from "@/lib/kolam-json-doc";
import { CodeBlock } from "../code-block";
import { shared, useShared } from "./store";

const selectedKey = shared("style");

/** Reads `#primitives` (or `#tailwind.css`) so a link can open the page on that key. */
function useHashSelection(keys: readonly string[]) {
  const [, select] = useShared(selectedKey);
  useEffect(() => {
    const fromHash = () => {
      const key = decodeURIComponent(window.location.hash.slice(1));
      if (keys.includes(key)) select(key);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [keys, select]);
}

function choose(key: string, select: (key: string) => void) {
  select(key);
  window.history.replaceState(null, "", `#${encodeURIComponent(key).replace(/%2E/g, ".")}`);
}

/** The example file: each key line is a button that shows that key in the card beside it. */
export function KolamJsonExample({
  lines,
  rows,
}: {
  lines: { text: string; key?: string }[];
  rows: OptionRow[];
}) {
  const [selected, select] = useShared(selectedKey);
  useHashSelection(rows.map((row) => row.key));
  const row = rows.find((candidate) => candidate.key === selected) ?? rows[0];
  const source = lines.map((line) => line.text).join("\n");

  return (
    <div className="not-prose my-6 grid gap-4 @2xl:grid-cols-[minmax(0,1fr)_20rem]">
      {/* The docs' one interactive code block: its key lines are buttons, so it draws its own
          lines, with the header and Copy of a code block. */}
      <div
        data-slot="code-block"
        data-variant="code"
        className="min-w-0 overflow-hidden rounded-card bg-code-surface text-code-text"
      >
        <div className="flex items-center justify-between border-code-text/10 border-b px-4 py-2">
          <span className="font-mono text-code-comment text-xs">kolam.json</span>
          <CopyButton
            value={source}
            aria-label="Copy kolam.json"
            variant="inline"
            className="[&_button:hover]:bg-code-text/10 [&_button:hover]:text-code-text [&_button]:text-code-comment"
          />
        </div>
        <ol
          aria-label="Example kolam.json"
          className="overflow-x-auto py-3 font-mono text-sm leading-6"
        >
          {lines.map((line, index) => {
            const number = index + 1;
            const active = line.key !== undefined && line.key === row?.key;
            const content = (
              <>
                <span aria-hidden="true" className="w-8 shrink-0 pe-3 text-end text-code-comment">
                  {number}
                </span>
                <span className="whitespace-pre">{line.text}</span>
              </>
            );
            return (
              <li
                key={index}
                className={`flex border-s-2 ${active ? "border-accent bg-code-text/10" : "border-transparent"}`}
              >
                {line.key ? (
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => choose(line.key as string, select)}
                    className="flex w-full min-w-max cursor-pointer text-start outline-none hover:bg-code-text/5 focus-visible:shadow-focus-ring"
                  >
                    {content}
                    <span className="sr-only"> · show {line.key}</span>
                  </button>
                ) : (
                  <span className="flex w-full min-w-max">{content}</span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
      {row ? <OptionCard row={row} /> : null}
    </div>
  );
}

function OptionCard({ row }: { row: OptionRow }) {
  return (
    <Card className="h-fit" aria-live="polite" aria-label={`${row.key} option`}>
      <div className="flex flex-col gap-3">
        <div>
          <p className="font-mono font-semibold text-foreground text-lg">{row.key}</p>
          <p className="font-mono text-accent-text text-sm">{row.type}</p>
        </div>
        <p className="text-muted-foreground text-sm leading-relaxed">{row.description}</p>
        <dl className="grid grid-cols-[6rem_1fr] gap-x-3 gap-y-1 text-sm">
          <dt className="text-muted-foreground">Default</dt>
          <dd className="font-mono text-foreground">{row.default}</dd>
          <dt className="text-muted-foreground">CLI flag</dt>
          <dd className="font-mono text-foreground">{row.flag}</dd>
          <dt className="text-muted-foreground">Used by</dt>
          <dd className="text-foreground">{row.usedBy}</dd>
        </dl>
        <CodeBlock code={row.snippet} language="json" data-option-snippet={row.key} />
        {row.link ? (
          <Link href={row.link.href} className={`${proseLink} text-sm`}>
            {row.link.label} →
          </Link>
        ) : null}
      </div>
    </Card>
  );
}

/** "All options": every key, filterable by name; the selected key's row is highlighted. */
export function KolamJsonOptions({ rows }: { rows: OptionRow[] }) {
  const [selected] = useShared(selectedKey);
  const [filter, setFilter] = useState("");
  const query = filter.trim().toLowerCase();
  const shown = query ? rows.filter((row) => row.key.toLowerCase().includes(query)) : rows;

  return (
    <div className="not-prose my-6 flex flex-col gap-4">
      <div className="sm:max-w-xs">
        <InputGroup
          type="search"
          aria-label="Filter options"
          placeholder="Filter, e.g. tailwind"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          start={<SearchIcon className="size-4" />}
        />
      </div>
      {shown.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-card border border-border p-6">
          <p className="text-foreground">No options match</p>
          <Button variant="outline" size="sm" onClick={() => setFilter("")}>
            Clear filter
          </Button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-card border border-border">
          <Table aria-label="All options">
            <TableHeader>
              <TableRow>
                <TableHead>Key</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Default</TableHead>
                <TableHead>Flag</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((row) => (
                <TableRow key={row.key} selected={row.key === selected}>
                  <TableCell className="font-mono font-medium">{row.key}</TableCell>
                  <TableCell className="font-mono text-muted-foreground text-xs">
                    {row.type}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{row.default}</TableCell>
                  <TableCell className="font-mono text-muted-foreground text-xs">
                    {row.flag}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
