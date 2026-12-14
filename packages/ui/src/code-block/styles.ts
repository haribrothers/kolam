import { tv } from "tailwind-variants";
import { focusRing, touchHitArea } from "../../system/control";

export const codeBlockStyles = tv({
  slots: {
    // Dark in both modes: every colour comes from the code tokens. The Shiki theme writes its
    // colours as --shiki-* variables, mapped here onto those tokens. Its scrollbars take the code
    // text colour (35% at rest, 55% under the pointer) on a transparent track, not the theme's
    // scrollbar tokens, so the thumb stays light on the dark panel in light mode.
    root: [
      "relative flex min-w-0 flex-col overflow-hidden rounded-lg bg-code-surface font-mono text-code-text",
      "[--scrollbar-thumb:color-mix(in_srgb,currentColor_35%,transparent)] [--scrollbar-thumb-hover:color-mix(in_srgb,currentColor_55%,transparent)] [--scrollbar-track:transparent]",
      "[--shiki-foreground:var(--code-text)] [--shiki-token-keyword:var(--code-keyword)] [--shiki-token-string:var(--code-string)] [--shiki-token-string-expression:var(--code-string)]",
      "[--shiki-token-comment:var(--code-comment)] [--shiki-token-function:var(--code-function)] [--shiki-token-constant:var(--code-function)] [--shiki-token-parameter:var(--code-text)]",
      "[--shiki-token-punctuation:var(--code-punctuation)] [--shiki-token-link:var(--code-string)] [--shiki-token-inserted:var(--code-success)] [--shiki-token-deleted:var(--code-danger)]",
    ],
    header:
      "flex h-9.5 shrink-0 items-center justify-between gap-3 border-code-text/10 border-b ps-3.5 pe-2 font-sans text-code-comment text-sm pointer-coarse:h-11",
    label: "flex min-w-0 items-center gap-2 font-mono [&_svg]:size-icon-sm [&_svg]:shrink-0",
    name: "truncate",
    copy: [
      "relative ms-auto inline-flex h-7 min-w-7 shrink-0 cursor-pointer select-none items-center justify-center gap-1.5 rounded-badge px-1.5 font-sans text-code-comment text-xs",
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-code-text/10 hover:text-code-text",
      "data-copied:text-code-text [&_svg]:size-icon-sm [&_svg]:shrink-0",
      focusRing,
      touchHitArea,
    ],
    check: "text-code-success",
    // Far enough from the edges that Copy's 44 px tap area stays inside the block on touch screens.
    floatingCopy: "absolute end-2 top-2 z-1",
    message:
      "absolute end-2 top-full z-(--z-tooltip) mt-1 w-max max-w-72 rounded-badge border-[length:var(--overlay-border-width,var(--border-width-surface,1px))] border-[color:var(--overlay-border-color,var(--border-color-surface,var(--border)))] bg-[var(--overlay-bg,var(--popover))] shadow-[shadow:var(--overlay-shadow,var(--shadow-overlay))] backdrop-filter-[var(--overlay-filter,none)] px-2 py-1.5 font-sans text-foreground text-xs",
    tabs: "min-w-0 gap-0",
    tabList: "gap-0.5 bg-transparent p-0",
    tab: "h-7 rounded-badge px-2.5 font-sans text-code-comment text-xs hover:text-code-text aria-selected:bg-code-text/10 aria-selected:text-code-text",
    panel: "rounded-none focus-visible:shadow-none",
    body: "relative min-w-0",
    // Scrolls sideways when a line is wider than the block, so it takes keyboard focus.
    pre: "m-0 min-w-0 overflow-x-auto py-3 outline-none focus-visible:shadow-focus-ring",
    code: "inline-block min-w-full",
    line: "flex min-h-[1lh] px-4 data-highlighted:bg-code-text/10",
    number:
      "me-4 inline-block w-[2ch] shrink-0 select-none text-end text-code-comment tabular-nums",
    text: "min-w-0 flex-1",
    prompt: "text-code-punctuation",
    success: "text-code-success",
    warning: "text-code-warning",
    danger: "text-code-danger",
    comment: "text-code-comment",
    // A collapsed block fades its last lines into the surface under "Show N more lines".
    more: "pointer-events-none absolute inset-x-0 bottom-0 flex h-20 items-end justify-center bg-linear-to-t from-code-surface from-35% to-transparent pb-3",
    moreButton: [
      "pointer-events-auto relative inline-flex h-7 cursor-pointer items-center rounded-badge bg-code-text/10 px-3 font-medium font-sans text-code-text text-xs",
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-code-text/15",
      focusRing,
      touchHitArea,
    ],
  },
  variants: {
    size: {
      sm: { pre: "text-xs leading-5" },
      md: { pre: "text-[0.8125rem] leading-[1.6]" },
    },
    wrap: {
      true: { pre: "whitespace-pre-wrap break-words", code: "block" },
      false: { pre: "whitespace-pre" },
    },
    collapsed: {
      true: { pre: "pb-14" },
      false: {},
    },
    headless: {
      true: { pre: "pe-12" },
      false: {},
    },
  },
  defaultVariants: { size: "md", wrap: false, collapsed: false, headless: false },
});

export interface CodeBlockTab {
  label: string;
  code: string;
  language?: string;
}

export interface CodeBlockProps {
  /** The code to show. */
  code?: string;
  /** A Shiki language id such as tsx, json, css or bash. Unknown languages show as plain text. */
  language?: string;
  /** Several files or package managers; the header shows them as tabs and Copy copies the shown one. */
  tabs?: CodeBlockTab[];
  /** A file name for the header. */
  title?: string;
  /** terminal colours prompts and ✔ ! ✖ lines; diff colours - + and @@ lines and keeps their signs. */
  variant?: "code" | "terminal" | "diff";
  /** sm 12 px, md 13 px. */
  size?: "sm" | "md";
  lineNumbers?: boolean;
  /** Line numbers (from 1) to tint. */
  highlight?: number[];
  /** Lines shown before "Show N more lines"; default 12. `false` always shows every line. */
  collapseAfter?: number | false;
  /** Wraps long lines instead of scrolling sideways. */
  wrap?: boolean;
}
