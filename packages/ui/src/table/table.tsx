"use client";

import {
  Children,
  type ComponentProps,
  createContext,
  isValidElement,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Icon } from "../icon";
import { Skeleton } from "../skeleton";
import {
  type TableBodyProps,
  type TableCellProps,
  type TableHeadProps,
  type TableProps,
  type TableRowProps,
  tableStyles,
} from "./styles";

interface TableContextValue {
  styles: ReturnType<typeof tableStyles>;
  striped: boolean;
  loading: boolean;
  columns: number;
}

const TableContext = createContext<TableContextValue>({
  styles: tableStyles(),
  striped: false,
  loading: false,
  columns: 1,
});

/** Where a row sits: header and footer rows don't highlight on hover. */
const SectionContext = createContext<"header" | "body" | "footer">("body");

/** The number of columns in the first header row, counting colSpan. */
function countColumns(children: ReactNode): number {
  let count = 0;
  Children.forEach(children, (section) => {
    if (count > 0 || !isValidElement(section) || section.type !== TableHeader) return;
    const rows = (section.props as { children?: ReactNode }).children;
    Children.forEach(rows, (row) => {
      if (count > 0 || !isValidElement(row)) return;
      Children.forEach((row.props as { children?: ReactNode }).children, (cell) => {
        if (isValidElement(cell))
          count += Number((cell.props as { colSpan?: number }).colSpan ?? 1);
      });
    });
  });
  return count;
}

function SortIcon({ sort }: { sort: "ascending" | "descending" | "none" }) {
  if (sort === "ascending") return <Icon name="arrow-up" />;
  if (sort === "descending") return <Icon name="arrow-down" />;
  return <Icon name="chevrons-up-down" />;
}

/** Whether the box's content is wider or taller than the box. */
function useScrolls(ref: RefObject<HTMLElement | null>): boolean {
  const [scrolls, setScrolls] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () =>
      setScrolls(
        element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight,
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    if (element.firstElementChild) observer.observe(element.firstElementChild);
    return () => observer.disconnect();
  }, [ref]);
  return scrolls;
}

/**
 * Rows and columns for comparing records. Name it with a TableCaption. Wide tables scroll inside
 * their box with the first column fixed.
 */
export function Table({
  density = "default",
  striped = false,
  stickyHeader = false,
  bordered = false,
  loading = false,
  className,
  children,
  ...props
}: TableProps) {
  const styles = tableStyles({ stickyHeader, bordered });
  const container = useRef<HTMLDivElement>(null);
  const scrolls = useScrolls(container);
  return (
    <TableContext value={{ styles, striped, loading, columns: countColumns(children) || 1 }}>
      {/* Compact density sets --table-row to 32 px for this table; default follows the page. */}
      <div
        data-slot="table-container"
        data-density={density === "compact" ? "compact" : undefined}
        ref={container}
        // A box that scrolls takes focus, so keyboard users can scroll it with the arrow keys.
        tabIndex={scrolls ? 0 : undefined}
        className={styles.container({ className })}
      >
        <table
          data-slot="table"
          aria-busy={loading || undefined}
          {...props}
          className={styles.table()}
        >
          {children}
        </table>
      </div>
    </TableContext>
  );
}

/** The table's name for screen readers. Add `className="sr-only"` to keep it unseen. */
export function TableCaption({ className, ...props }: ComponentProps<"caption">) {
  const { styles } = useContext(TableContext);
  return <caption data-slot="table-caption" {...props} className={styles.caption({ className })} />;
}

export function TableHeader({ className, children, ...props }: ComponentProps<"thead">) {
  const { styles } = useContext(TableContext);
  return (
    <thead data-slot="table-header" {...props} className={styles.header({ className })}>
      <SectionContext value="header">{children}</SectionContext>
    </thead>
  );
}

/** The rows. While the table is loading it shows skeleton rows instead of its children. */
export function TableBody({
  skeletonRows = 4,
  columns,
  className,
  children,
  ...props
}: TableBodyProps) {
  const context = useContext(TableContext);
  const { styles } = context;
  const cells = Array.from({ length: columns ?? context.columns }, (_, i) => i);
  return (
    <tbody data-slot="table-body" {...props} className={styles.body({ className })}>
      <SectionContext value="body">
        {context.loading
          ? Array.from({ length: skeletonRows }, (_, row) => (
              <tr key={row} data-slot="table-skeleton-row" className={styles.row()}>
                {cells.map((cell) => (
                  <td key={cell} className={styles.cell()}>
                    <Skeleton className="w-3/4" />
                  </td>
                ))}
              </tr>
            ))
          : children}
      </SectionContext>
    </tbody>
  );
}

export function TableFooter({ className, children, ...props }: ComponentProps<"tfoot">) {
  const { styles } = useContext(TableContext);
  return (
    <tfoot data-slot="table-footer" {...props} className={styles.footer({ className })}>
      <SectionContext value="footer">{children}</SectionContext>
    </tfoot>
  );
}

/** A row. Body rows highlight on hover; `selected` gives the active background. */
export function TableRow({ selected = false, className, ...props }: TableRowProps) {
  const { striped } = useContext(TableContext);
  const section = useContext(SectionContext);
  const body = section === "body";
  return (
    <tr
      data-slot="table-row"
      data-selected={selected || undefined}
      {...props}
      className={tableStyles({ interactive: body, striped: body && striped }).row({ className })}
    />
  );
}

/**
 * A column heading. With `onSort` it is a button that sorts by this column; `end` sits after it,
 * outside the button.
 */
export function TableHead({
  numeric = false,
  sort,
  onSort,
  end,
  className,
  children,
  scope,
  ...props
}: TableHeadProps) {
  const { styles } = useContext(TableContext);
  const section = useContext(SectionContext);
  const sorted = sort === "ascending" || sort === "descending";
  const heading = onSort ? (
    <button
      type="button"
      data-sorted={sorted || undefined}
      onClick={onSort}
      className={styles.sort()}
    >
      {children}
      <SortIcon sort={sort ?? "none"} />
    </button>
  ) : (
    children
  );
  return (
    <th
      data-slot="table-head"
      scope={scope ?? (section === "header" ? "col" : "row")}
      aria-sort={onSort || sort ? (sort ?? "none") : undefined}
      {...props}
      className={styles.head({ numeric, className })}
    >
      {end ? (
        <span className={styles.headInner()}>
          {heading}
          {end}
        </span>
      ) : (
        heading
      )}
    </th>
  );
}

/** A cell. `numeric` right-aligns it with tabular figures. */
export function TableCell({ numeric = false, className, ...props }: TableCellProps) {
  const { styles } = useContext(TableContext);
  return <td data-slot="table-cell" {...props} className={styles.cell({ numeric, className })} />;
}
