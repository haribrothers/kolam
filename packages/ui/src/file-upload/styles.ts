import type { ReactNode } from "react";
import { tv } from "tailwind-variants";
import { controlHeight, disabledControl, focusRing, touchTarget } from "../../system/control";

export const fileUploadStyles = tv({
  slots: {
    root: "flex w-full flex-col gap-3",
    dropzone: [
      "group flex min-h-30 w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-card border-[length:var(--field-border-width,var(--border-width-control,1px))] border-[color:var(--field-border-color,var(--border-color-control,var(--input)))] border-dashed bg-surface px-4 py-5 text-center text-foreground",
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-hover",
      "data-dragging:border-accent data-dragging:bg-accent-subtle data-dragging:text-accent-text",
      focusRing,
      disabledControl,
    ],
    dropIcon: "size-icon-md text-muted-foreground group-data-dragging:text-accent-text",
    dropTitle: "font-medium text-sm",
    browse: "underline underline-offset-2",
    hint: "text-muted-foreground text-xs group-data-dragging:text-accent-text",
    buttonRow: "flex flex-wrap items-center gap-3",
    button: [
      "inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-[var(--button-radius,var(--radius-control))] border-[length:var(--button-border-width,var(--border-width-control,1px))] border-[color:var(--button-border-color,var(--border-color-control,var(--input)))] bg-[var(--button-outline-bg,var(--surface))] px-4 font-[number:var(--button-weight,var(--weight-control,500))] text-foreground text-sm",
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-hover active:bg-hover",
      "[&_svg]:size-icon-sm [&_svg]:shrink-0",
      controlHeight.md,
      touchTarget,
      focusRing,
      disabledControl,
    ],
    list: "flex flex-col gap-2",
    item: "flex items-center gap-3 rounded-control border border-border bg-surface px-3 py-2 text-sm data-[status=rejected]:border-danger data-[status=failed]:border-danger",
    fileIcon: "size-icon-md shrink-0 text-muted-foreground",
    thumb: "size-10 shrink-0 rounded-badge border border-border bg-muted object-cover",
    body: "flex min-w-0 flex-1 flex-col gap-1",
    line: "flex items-baseline justify-between gap-3",
    name: "truncate font-medium",
    // A size takes its reading order from its own text, so "84 MB" never turns into "MB 84".
    size: "shrink-0 text-muted-foreground text-xs tabular-nums [unicode-bidi:plaintext]",
    progress: "h-1 w-full overflow-hidden rounded-full bg-track",
    bar: "h-full rounded-full bg-primary transition-[width] duration-(--duration-fast) ease-standard",
    error:
      "flex items-center gap-1.5 text-danger-text text-xs [&_svg]:size-icon-sm [&_svg]:shrink-0",
    done: "shrink-0 text-success [&_svg]:size-icon-md",
    remove: [
      "inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-badge text-muted-foreground hover:bg-hover hover:text-foreground [&_svg]:size-icon-sm",
      focusRing,
    ],
  },
});

export interface FileUploadProps {
  /** File types to allow, as in the input's accept attribute: ".png,.jpg,application/pdf". */
  accept?: string;
  /** The largest file to allow, in bytes (10 MB is 10 * 1024 * 1024). */
  maxSize?: number;
  /** Allows picking or dropping more than one file. */
  multiple?: boolean;
  /** Uploads one file; call `progress` with 0 to 100 as it goes. A rejected promise marks it failed. */
  onUpload: (file: File, progress: (pct: number) => void) => Promise<void>;
  /** A dropzone (default), a button only, or a dropzone that shows image previews. */
  variant?: "dropzone" | "button" | "image";
  /** Replaces the hint built from `accept` and `maxSize`. */
  hint?: string;
  /** Called when the person removes a file from the list. */
  onRemove?: (file: File) => void;
  disabled?: boolean;
  /** The button label in the button variant. */
  children?: ReactNode;
  className?: string;
  id?: string;
  "aria-label"?: string;
}
