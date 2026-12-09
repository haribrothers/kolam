import { tv } from "tailwind-variants";
import { touchHitArea } from "../../system/control";

export const attachmentStyles = tv({
  slots: {
    root: "inline-flex min-w-0 max-w-60 flex-col gap-1.5 align-top",
    // A 48 px chip; a link inside stretches over it, so the whole chip opens the file.
    chip: "relative flex h-12 min-w-0 items-center gap-2.5 overflow-hidden rounded-control border border-border bg-surface ps-2 pe-3",
    // The 32 px tile in front of the name.
    preview:
      "flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-badge [&_svg]:size-icon-sm",
    previewImage: "size-full object-cover",
    text: "flex min-w-0 flex-1 flex-col",
    name: "truncate font-medium text-foreground text-sm leading-snug",
    link: "rounded-xs outline-none after:absolute after:inset-0 after:rounded-control after:content-[''] hover:underline focus-visible:after:shadow-focus-ring",
    detail: "truncate text-muted-foreground text-xs tabular-nums leading-snug",
    remove:
      "relative z-1 -me-1.5 size-7! shrink-0 text-muted-foreground hover:text-foreground pointer-coarse:-me-2",
    // A 3 px bar along the bottom edge, in the accent colour on the track. Its label is read out
    // when the upload starts and ends, and stays hidden from sight: the detail says it in words.
    progress: [
      "absolute inset-x-0 bottom-0",
      // The label row comes first; without a label the track does.
      "[&>div>:first-child:not(:has([data-slot=progress-indicator]))]:sr-only",
      "[&_:has(>[data-slot=progress-indicator])]:h-0.75 [&_:has(>[data-slot=progress-indicator])]:rounded-none",
      "[&_[data-slot=progress-indicator]]:rounded-none [&_[data-slot=progress-indicator]]:bg-accent",
    ],
    message: "text-danger-text text-xs leading-snug",
    // A picture added to the prompt: a 96 px thumbnail with the remove button on its corner.
    thumbnail: "relative size-24 shrink-0",
    thumbnailImage: "size-full rounded-control border border-border bg-muted object-cover",
    // A 24 px button that still takes taps across 44 px on touch screens.
    thumbnailRemove: [
      "absolute! end-1 top-1 z-1 size-6! rounded-full! border border-border bg-surface! p-0 text-foreground shadow-[shadow:var(--overlay-shadow,var(--shadow-overlay))] [&_svg]:size-3.5!",
      "pointer-coarse:min-h-0 pointer-coarse:min-w-0",
      touchHitArea,
    ],
    // A picture in a message: 240 px wide, narrower when its row is.
    picture: "block h-auto w-60 max-w-full rounded-card border border-border bg-muted",
    pictureLink: "block w-fit rounded-card outline-none focus-visible:shadow-focus-ring",
  },
  variants: {
    kind: {
      file: { preview: "bg-accent-subtle text-accent-text" },
      image: { preview: "bg-info-subtle text-info-text" },
    },
    failed: {
      true: {
        chip: "border-danger",
        preview: "bg-danger-subtle text-danger-text",
        detail: "text-danger-text",
      },
    },
  },
  defaultVariants: { kind: "file", failed: false },
});

export interface AttachmentProps {
  /** The file name, such as "q4-report.pdf". It ends with an ellipsis when it is longer than the chip. */
  name: string;
  /** The type and size, such as "PDF · 2.4 MB". */
  detail?: string;
  /** file shows a file icon; image shows the picture from `src`. */
  kind?: "file" | "image";
  /** The picture, for `kind="image"`. */
  src?: string;
  /** Where the file opens: the name, or the picture, becomes a link. */
  href?: string;
  /** 0–100 while uploading: a bar along the bottom and "Uploading · 64%". */
  progress?: number;
  /** What went wrong, in a few words, such as "Over 10 MB". */
  error?: string;
  /** Shows a remove button named after the file. Without it the attachment is read only. */
  onRemove?: () => void;
}

/** "Over 10 MB" becomes "over 10 MB" inside a sentence. */
const inSentence = (text: string) =>
  /^[A-Z][a-z]/.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text;

/** The full message beside a failed upload: what happened, and why. */
export function uploadError(name: string, error: string): string {
  const reason = inSentence(error.trim()).replace(/[.!]$/, "");
  return `Couldn't upload ${name}. The file is ${reason}.`;
}
