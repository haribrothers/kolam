"use client";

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
  groupColourRows,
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
  return (
    <span className="inline-flex items-center gap-2 font-mono text-xs">
      {swatch ? <Swatch color={value} /> : null}
      {value}
    </span>
  );
}

/** A marker for a token whose high-contrast value differs, with that value in a tooltip. */
function ContrastValue({ token, value }: { token: string; value: string }) {
  return (
    <Tooltip content={`High contrast: ${value}`}>
      <button
        type="button"
        className={`ms-2 inline-flex h-5 items-center justify-center rounded-xs pointer-coarse:min-h-touch-min pointer-coarse:min-w-touch-min border border-border px-1 font-mono text-[0.6875rem] text-muted-foreground ${focusRing}`}
      >
        HC
        <span className="sr-only">
          {" "}
          (high contrast value of {token}: {value})
        </span>
      </button>
    </Tooltip>
  );
}

function Value({ row }: { row: TokenRow }) {
  if (row.value !== undefined) return <ModeValue value={row.value} />;
  return (
    <span className="flex flex-col gap-1">
      <ModeValue value={row.light} />
      <span className="font-mono text-muted-foreground text-xs">Dark {row.dark}</span>
    </span>
  );
}

function TokenTable({ tab, rows, label }: { tab: TokenTab; rows: TokenRow[]; label?: string }) {
  const colour = tab === "colour";
  return (
    <Table aria-label={label ?? `${tokenTabLabels[tab]} tokens`}>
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
          <TableHead>Tailwind</TableHead>
          <TableHead>Used for</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.token} data-token={row.name}>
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
              <TableCell className="max-w-64 break-words">
                <Value row={row} />
                {row.contrast ? <ContrastValue token={row.token} value={row.contrast} /> : null}
              </TableCell>
            )}
            <TableCell className="whitespace-nowrap font-mono text-muted-foreground text-xs">
              {row.tailwind || "—"}
            </TableCell>
            <TableCell className="min-w-56">{row.usedFor}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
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
      {groupColourRows(rows).map((group) => {
        const table = (
          <TokenTable tab="colour" rows={group.rows} label={`${group.title} colour tokens`} />
        );
        if (!group.collapsed) {
          return (
            <section key={group.id} data-colour-group={group.id} className="flex flex-col gap-2">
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
            <section data-colour-group={group.id} className="flex flex-col gap-2">
              <h3 className="font-semibold text-foreground text-sm">
                <CollapsibleTrigger data-colour-group-trigger={group.id}>
                  {group.title} · {group.rows.length} · rarely changed
                </CollapsibleTrigger>
              </h3>
              <CollapsibleContent>{table}</CollapsibleContent>
            </section>
          </Collapsible>
        );
      })}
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
