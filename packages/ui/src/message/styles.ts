import type { ReactNode } from "react";
import { tv } from "tailwind-variants";

/** One blink of the streaming caret. Added to the document once. */
export const caretKeyframes = "@keyframes kolam-caret{50%{opacity:0}}";

export const messageStyles = tv({
  slots: {
    // Content runs flat across the thread, up to 720 px wide.
    root: "group/message flex w-full min-w-0 max-w-180 gap-3 text-foreground",
    avatar: "flex shrink-0 pt-0.5",
    body: "flex min-w-0 flex-1 flex-col gap-1.5",
    header: "flex min-h-7 items-baseline gap-2 pt-1",
    name: "font-medium text-foreground text-sm",
    time: "text-muted-foreground text-xs tabular-nums",
    content: [
      "min-w-0 break-words text-sm leading-relaxed",
      "[&>:first-child]:mt-0 [&>:last-child]:mb-0 [&_p]:my-2 [&_li]:my-0.5",
      "[&_ul]:my-2 [&_ul]:list-disc [&_ul]:ps-5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:ps-5",
      "[&_h1]:mt-4 [&_h1]:mb-2 [&_h1]:font-semibold [&_h1]:text-lg [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:font-semibold [&_h2]:text-base",
      "[&_h3]:mt-3 [&_h3]:mb-1.5 [&_h3]:font-semibold [&_h4]:mt-3 [&_h4]:mb-1.5 [&_h4]:font-medium",
      "[&_blockquote]:my-2 [&_blockquote]:border-border [&_blockquote]:border-s-[length:var(--message-blockquote-border-width,2px)] [&_blockquote]:ps-3 [&_blockquote]:text-muted-foreground",
      "[&_hr]:my-3 [&_hr]:border-border [&_table]:my-2 [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto",
      "[&_th]:border-border [&_th]:border-b [&_th]:px-2 [&_th]:py-1 [&_th]:text-start [&_th]:font-medium",
      "[&_td]:border-border [&_td]:border-b [&_td]:px-2 [&_td]:py-1 [&_[data-slot=code-block]]:my-2",
    ],
    // Until the Markdown parser has loaded, the source shows as plain text with its line breaks.
    plain: "whitespace-pre-wrap",
    link: "rounded-xs text-accent-text underline underline-offset-2 outline-none hover:no-underline focus-visible:shadow-focus-ring",
    inlineCode: "rounded-xs bg-muted px-1 py-0.5 font-mono text-[0.8125rem]",
    image: "my-2 h-auto max-w-full rounded-control",
    // The caret follows the last word; with reduced motion it stays lit.
    caret: [
      "ms-0.5 inline-block h-[1.1em] w-0.5 translate-y-0.5 bg-foreground align-baseline",
      "animate-[kolam-caret_calc(var(--duration-slower)*2)_step-end_infinite] motion-reduce:animate-none",
    ],
    attachments: "flex flex-wrap gap-2",
    error:
      "flex items-start gap-2 text-danger-text text-sm [&_svg]:mt-0.5 [&_svg]:size-icon-md [&_svg]:shrink-0",
    retry: "self-start",
    // Shown on hover and while focus is inside; always in the Tab order. Touch screens have no
    // hover, so the actions stay visible there.
    actions: [
      "flex items-center gap-0.5 opacity-0 transition-opacity duration-(--duration-fast) ease-standard",
      "focus-within:opacity-100 group-hover/message:opacity-100 group-focus-within/message:opacity-100 pointer-coarse:opacity-100 [@media(hover:none)]:opacity-100",
    ],
    action:
      "size-7! text-muted-foreground hover:text-foreground aria-pressed:bg-muted aria-pressed:text-foreground",
    // On touch screens the copy button keeps a full 44 px to itself beside its neighbours.
    copy: "text-muted-foreground pointer-coarse:mx-2",
  },
  variants: {
    // Actions that stay, for the last reply in a thread or a layout with no hover.
    showActions: { hover: {}, always: { actions: "opacity-100" } },
    role: {
      assistant: {},
      // The user's turn sits in a bubble at the end, with no avatar.
      user: { root: "flex-col items-end gap-1", actions: "justify-end" },
      system: { root: "justify-center text-center text-muted-foreground text-xs" },
    },
  },
  defaultVariants: { role: "assistant" },
});

export interface MessageProps {
  /** Who is speaking. user sits in a bubble at the end, assistant runs flat, system is a centred note. */
  role: "user" | "assistant" | "system";
  /** Markdown. Raw HTML shows as escaped text and only http, https and mailto links render. */
  content?: string;
  /** The speaker's name, shown above the content. */
  name?: string;
  /** The speaker's avatar, 24 or 28 px. Defaults to initials from `name`. */
  avatar?: ReactNode;
  /** Shown after the name, such as "10:42". */
  time?: string;
  /** While true a caret follows the last word and the actions stay hidden. */
  streaming?: boolean;
  /** What went wrong, shown with an alert icon; with `onRetry` it gets a "Try again" button. */
  error?: ReactNode;
  /** Files shown under the content: `attachment` items. */
  attachments?: ReactNode;
  /** The steps the assistant took, shown above the content: a `trace`. */
  trace?: ReactNode;
  /** Shows "Try again". */
  onRetry?: () => void;
  /** Shows "Good reply", a toggle: called with "good" when pressed and null when released. */
  onFeedback?: (value: "good" | "bad" | null) => void;
  /** both: "Bad reply" joins "Good reply", and pressing one releases the other. Default good. */
  feedback?: "good" | "both";
  /** User messages: shows "Edit message". */
  onEdit?: () => void;
  /** Replaces the default actions. */
  actions?: ReactNode;
  /** hover: the actions show on hover and focus, and always on touch screens. always: they stay. Default hover. */
  showActions?: "hover" | "always";
  /** Remote images render as links named by their alt text unless this returns true for the URL. */
  allowImage?: (url: string) => boolean;
}

/**
 * The URL as written when it is an http, https or mailto link, otherwise null. Model output is
 * untrusted, so every other scheme, and any URL without one, renders as plain text.
 */
export function safeUrl(url: string | undefined): string | null {
  const trimmed = (url ?? "").trim();
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(trimmed)?.[1]?.toLowerCase();
  return scheme === "http" || scheme === "https" || scheme === "mailto" ? trimmed : null;
}
