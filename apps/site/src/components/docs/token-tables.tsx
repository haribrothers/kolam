"use client";

import { Badge } from "@internal/ui/components/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@internal/ui/components/collapsible";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@internal/ui/components/table";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@internal/ui/components/tabs";
import { Tooltip } from "@internal/ui/components/tooltip";
import { focusRing } from "@internal/ui/system/control";
import {
  cssValueLines,
  groupColourRows,
  type TokenGroup,
  type TokenRow,
  type TokenTab,
  tokenTabLabels,
  tokenTabs,
} from "@/lib/token-reference";

function Swatch({ color }: { color: string }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block size-4 shrink-0 rounded-xs border border-border"
      style={{ background: color }}
    />
  );
}

function ModeValue({ value, swatch }: { value: string | undefined; swatch?: boolean }) {
  if (value === undefined) return null;
  const lines = cssValueLines(value);
  if (lines.length === 1) {
    return (
      <span className="inline-flex items-center gap-2 font-mono text-xs">
        {swatch ? <Swatch color={value} /> : null}
        {value}
      </span>
    );
  }
  // A long value, such as a stack of gradients: one layer per line, its arguments indented.
  return (
    <span className="inline-flex items-start gap-2 font-mono text-xs">
      {swatch ? <Swatch color={value} /> : null}
      <span className="flex flex-col">
        {lines.map((line, index) => (
          <span key={`${index}-${line}`} className="whitespace-pre">
            {line}
          </span>
        ))}
      </span>
    </span>
  );
}

/**
 * A marker for a token whose high-contrast value differs, with that value in a tooltip. A look
 * token that turns solid resets in high contrast and with reduced transparency alike.
 */
function ContrastValue({ token, value, solid }: { token: string; value: string; solid?: boolean }) {
  const when = solid ? "High contrast and reduced transparency" : "High contrast";
  return (
    <Tooltip content={`${when}: ${value}`}>
      <button
        type="button"
        className={`ms-2 inline-flex h-5 items-center justify-center rounded-xs pointer-coarse:min-h-touch-min pointer-coarse:min-w-touch-min border border-border px-1 font-mono text-[0.6875rem] text-muted-foreground ${focusRing}`}
      >
        HC
        <span className="sr-only">
          {" "}
          ({when.toLowerCase()} value of {token}: {value})
        </span>
      </button>
    </Tooltip>
  );
}

function Value({ row }: { row: TokenRow }) {
  const changed = row.changed ? (
    <Badge variant="accent" size="sm" className="ms-2">
      changed
    </Badge>
  ) : null;
  if (row.value !== undefined) {
    return (
      <span className="inline-flex flex-wrap items-center gap-y-1">
        <ModeValue value={row.value} swatch={row.swatch} />
        {changed}
      </span>
    );
  }
  return (
    <span className="flex flex-col gap-1">
      <ModeValue value={row.light} swatch={row.swatch} />
      <span className="flex gap-1 text-muted-foreground">
        <span className="font-mono text-xs">Dark </span>
        <ModeValue value={row.dark} />
      </span>
    </span>
  );
}

function TokenTable({
  tab,
  rows,
  label,
}: {
  tab: TokenTab | "group";
  rows: TokenRow[];
  label?: string;
}) {
  const colour = tab === "colour";
  // A look's groups have no Tailwind classes, so they leave that column out.
  const tailwind = tab !== "group";
  return (
    <Table aria-label={label ?? `${tab === "group" ? "Look" : tokenTabLabels[tab]} tokens`}>
      <TableHeader>
        <TableRow>
          <TableHead>Token</TableHead>
          {colour ? (
            <>
              <TableHead>Light</TableHead>
              <TableHead>Dark</TableHead>
            </>
          ) : (
            <TableHead>Value</TableHead>
          )}
          {tailwind ? <TableHead>Tailwind</TableHead> : null}
          <TableHead>Used for</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow
            key={row.token}
            data-token={row.name}
            data-solid={row.solid ? "" : undefined}
            data-changed={row.changed ? "" : undefined}
          >
            <TableCell className="whitespace-nowrap font-mono text-xs">{row.token}</TableCell>
            {colour ? (
              <>
                <TableCell className="whitespace-nowrap">
                  <ModeValue value={row.light ?? row.value} swatch={row.swatch} />
                  {row.contrast ? <ContrastValue token={row.token} value={row.contrast} /> : null}
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  <ModeValue value={row.dark ?? row.value} swatch={row.swatch} />
                </TableCell>
              </>
            ) : (
              <TableCell className="max-w-md break-words">
                <Value row={row} />
                {row.contrast ? (
                  <ContrastValue token={row.token} value={row.contrast} solid={row.solid} />
                ) : null}
              </TableCell>
            )}
            {tailwind ? (
              <TableCell className="whitespace-nowrap font-mono text-muted-foreground text-xs">
                {row.tailwind || "—"}
              </TableCell>
            ) : null}
            <TableCell className="min-w-56">{row.usedFor}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/**
 * Token groups stacked one under another, each a heading with its count and its table. A
 * collapsed group starts closed behind a trigger that says why, such as "rarely changed".
 * `dataName` names the data attribute each section carries, such as `colour-group`.
 */
export function TokenGroupSections({
  groups,
  tab = "group",
  dataName = "token-group",
  label = (group) => `${group.title} tokens`,
}: {
  groups: TokenGroup[];
  tab?: TokenTab | "group";
  dataName?: string;
  label?: (group: TokenGroup) => string;
}) {
  return groups.map((group) => {
    const table = <TokenTable tab={tab} rows={group.rows} label={label(group)} />;
    const data = { [`data-${dataName}`]: group.id };
    if (!group.collapsed) {
      return (
        <section key={group.id} {...data} className="flex flex-col gap-2">
          <h3 className="font-semibold text-foreground text-sm">
            {group.title}{" "}
            <span className="font-normal text-muted-foreground">{group.rows.length}</span>
          </h3>
          {table}
        </section>
      );
    }
    return (
      <Collapsible key={group.id} className="flex flex-col gap-2">
        <section {...data} className="flex flex-col gap-2">
          <h3 className="font-semibold text-foreground text-sm">
            <CollapsibleTrigger {...{ [`data-${dataName}-trigger`]: group.id }}>
              {group.title} · {group.rows.length} · {group.note ?? "rarely changed"}
            </CollapsibleTrigger>
          </h3>
          <CollapsibleContent>{table}</CollapsibleContent>
        </section>
      </Collapsible>
    );
  });
}

/**
 * The colour tab: the colours people use in their own code first, each group in its own table;
 * code, chart and component-specific colours follow the theme by themselves and start collapsed.
 */
function ColourGroups({ rows }: { rows: TokenRow[] }) {
  return (
    <div className="flex flex-col gap-6">
      <p className="text-muted-foreground text-sm">
        All {rows.length} colours are built from the colour settings above. You'll use the first
        groups in your own code; the collapsed ones follow your theme on their own.
      </p>
      <TokenGroupSections
        groups={groupColourRows(rows)}
        tab="colour"
        dataName="colour-group"
        label={(group) => `${group.title} colour tokens`}
      />
    </div>
  );
}

/** The tab list and one table per token group. */
export function TokenTables({ groups }: { groups: Record<TokenTab, TokenRow[]> }) {
  return (
    <Tabs variant="pill" defaultValue="colour" className="not-prose my-6">
      <TabsList aria-label="Token groups">
        {tokenTabs.map((tab) => (
          <TabsTab key={tab} value={tab}>
            {tokenTabLabels[tab]}
          </TabsTab>
        ))}
      </TabsList>
      {tokenTabs.map((tab) => (
        <TabsPanel key={tab} value={tab} className="mt-4">
          {tab === "colour" ? (
            <ColourGroups rows={groups[tab]} />
          ) : (
            <TokenTable tab={tab} rows={groups[tab]} />
          )}
        </TabsPanel>
      ))}
    </Tabs>
  );
}

/**
 * Token groups stacked like the colour groups, each with its heading, count and table, such as
 * the tokens a look sets.
 */
export function TokenGroupList({
  groups,
  className = "",
}: {
  groups: TokenGroup[];
  className?: string;
}) {
  if (groups.length === 0) return null;
  return (
    <div className={`not-prose flex flex-col gap-6 ${className}`}>
      <TokenGroupSections groups={groups} />
    </div>
  );
}
