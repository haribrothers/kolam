import type { ComponentProps, ReactNode } from "react";

/**
 * An app window in a picture: a title bar with the three window dots, its title and an optional
 * toolbar, then the body on the surface colour.
 */
export function Window({
  title,
  centred = false,
  toolbar,
  className = "",
  bodyClassName = "",
  children,
  ...props
}: Omit<ComponentProps<"div">, "title"> & {
  title: ReactNode;
  /** The title in the middle of the bar, as on a document window, instead of after the dots. */
  centred?: boolean;
  toolbar?: ReactNode;
  bodyClassName?: string;
}) {
  return (
    <div
      className={`flex flex-col overflow-hidden rounded-xl border border-border bg-surface text-foreground text-sm shadow-overlay ${className}`}
      {...props}
    >
      <div className="relative flex h-9 shrink-0 items-center gap-3 border-border border-b bg-background-sunken px-3.5">
        <span className="flex gap-1.5">
          <i className="size-2.5 rounded-full bg-danger" />
          <i className="size-2.5 rounded-full bg-warning" />
          <i className="size-2.5 rounded-full bg-success" />
        </span>
        <span
          className={`truncate font-semibold text-[0.8125rem] text-foreground ${centred ? "absolute inset-x-24 text-center" : ""}`}
        >
          {title}
        </span>
        {toolbar ? <span className="ms-auto">{toolbar}</span> : null}
      </div>
      <div className={`flex min-h-0 flex-1 flex-col ${bodyClassName}`}>{children}</div>
    </div>
  );
}
