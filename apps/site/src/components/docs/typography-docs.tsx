import { Badge } from "@internal/ui/components/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@internal/ui/components/table";
import { tokens } from "@kolamui/tokens";
import Link from "next/link";
import { typePageUrl } from "@/lib/type-page";
import { scaleTable } from "@/lib/typography-docs";

/** The type scale tokens, generated from the token data: size, line height, weight and role. */
export function TypeScaleTable() {
  return (
    <div className="not-prose my-6 overflow-x-auto rounded-card border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Class</TableHead>
            <TableHead>Size / line</TableHead>
            <TableHead>Weight</TableHead>
            <TableHead>Tracking</TableHead>
            <TableHead>Font</TableHead>
            <TableHead>Used for</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {scaleTable(tokens.type).map((row) => (
            <TableRow key={row.token} data-token={row.token}>
              <TableCell className="font-mono">{row.token}</TableCell>
              <TableCell className="whitespace-nowrap font-mono">{row.size}</TableCell>
              <TableCell className="font-mono">{row.weight}</TableCell>
              <TableCell className="font-mono">{row.tracking}</TableCell>
              <TableCell>
                <Badge variant="outline" size="sm">
                  {row.font}
                </Badge>
              </TableCell>
              <TableCell className="text-muted-foreground">{row.usedFor}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** The band at the foot of the page that opens the Type page. */
export function TypeBand() {
  return (
    <div className="not-prose my-8 flex flex-wrap items-center justify-between gap-4 rounded-card border border-border bg-surface p-5">
      <p className="text-sm">
        <strong className="font-semibold">Try it on the Type page.</strong>{" "}
        <span className="text-muted-foreground">
          Pick or shuffle a pairing, see it on the scale and on real screens, and copy the command.
        </span>
      </p>
      <Link
        href={typePageUrl}
        className="font-medium text-sm underline underline-offset-4 hover:text-accent-text"
      >
        Open the Type page →
      </Link>
    </div>
  );
}
