import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@internal/ui/components/table";
import type { ComponentPageData } from "@/lib/components/catalog";

const code = "font-mono text-sm";

/**
 * A component's or effect's props: a table from 640 px, one card per prop below that. A page
 * with no props of its own says so.
 */
export function PropsTable({ page }: { page: Pick<ComponentPageData, "title" | "props"> }) {
  if (page.props.length === 0) {
    return (
      <p className="text-muted-foreground">
        {page.title} takes no props of its own beyond <code className={code}>children</code> and{" "}
        <code className={code}>className</code>.
      </p>
    );
  }
  return (
    <>
      <div className="hidden sm:block" data-testid="props-table">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Prop</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Default</TableHead>
              <TableHead>Description</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {page.props.map((prop) => (
              <TableRow key={prop.name}>
                <TableCell className={`${code} text-foreground`}>
                  {prop.name}
                  {prop.required ? <span className="sr-only"> (required)</span> : null}
                  {prop.required ? (
                    <span aria-hidden="true" className="text-danger-text">
                      *
                    </span>
                  ) : null}
                </TableCell>
                <TableCell className={`${code} text-muted-foreground`}>{prop.type}</TableCell>
                <TableCell className={`${code} text-muted-foreground`}>
                  {prop.default ?? "—"}
                </TableCell>
                <TableCell>{prop.description ?? ""}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ul className="flex flex-col gap-3 sm:hidden" data-testid="props-cards">
        {page.props.map((prop) => (
          <li key={prop.name} className="flex flex-col gap-1 rounded-card border border-border p-3">
            <span className={`${code} text-foreground`}>
              {prop.name}
              {prop.required ? " (required)" : ""}
            </span>
            <span className={`${code} break-words text-muted-foreground text-xs`}>
              {prop.type} · default {prop.default ?? "—"}
            </span>
            {prop.description ? (
              <span className="text-foreground text-sm">{prop.description}</span>
            ) : null}
          </li>
        ))}
      </ul>
    </>
  );
}
