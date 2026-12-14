import type { ReactNode } from "react";
import { tv } from "tailwind-variants";
import { fieldFocusWithin } from "../../system/control";

export const promptInputStyles = tv({
  slots: {
    root: "flex w-full flex-col gap-2",
    // The box: 16 px corners on the surface with the field edge; focus inside shows the ring edge
    // and its soft halo, as a field does.
    box: [
      "flex min-w-0 flex-col gap-1 rounded-2xl border-[length:var(--field-border-width,var(--border-width-control,1px))] border-[color:var(--field-border-color,var(--border-color-control,var(--input)))] bg-[var(--field-bg,var(--surface))] shadow-[shadow:var(--field-shadow,0_0_#0000)] p-2",
      "transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard",
      fieldFocusWithin,
    ],
    attachments: "flex flex-wrap items-start gap-2 px-1 pt-1",
    // The text area draws no box of its own: the prompt input is the field. Set from here so it
    // holds with the counter too, when the text area wraps itself in a root.
    fieldRoot: [
      "min-w-0 flex-1",
      "[&_textarea]:border-0 [&_textarea]:bg-transparent [&_textarea]:px-2 [&_textarea]:py-1.5 [&_textarea]:shadow-none",
      "[&_textarea]:focus:[--tw-ring-shadow:0_0_#0000] [&_textarea]:disabled:opacity-100",
      "[&_[data-slot=textarea-root]]:gap-0 [&_[data-slot=textarea-root]>span]:px-2",
    ],
    toolbar: "flex min-w-0 items-center gap-1",
    // 28 px icon buttons.
    tool: "size-7! text-muted-foreground hover:text-foreground",
    model:
      "h-7! gap-1 px-2! font-normal text-muted-foreground text-xs hover:text-foreground [&_svg]:size-3.5",
    modelItem: "flex flex-col",
    modelDescription: "text-muted-foreground text-xs",
    // A 32 px round button on the primary colour.
    send: "ms-auto size-8! rounded-full! [&_svg]:size-4",
    note: "px-1 text-muted-foreground text-xs",
  },
  variants: {
    variant: {
      default: {},
      // One line: the text area and the buttons share a row until the text grows.
      compact: {
        box: "flex-row flex-wrap items-end",
        attachments: "basis-full",
        fieldRoot: "basis-40",
        toolbar: "shrink-0",
      },
    },
    disabled: {
      // The whole input dims once; the controls inside it do not dim again.
      true: { box: "opacity-(--opacity-disabled) [&_button]:disabled:opacity-100" },
    },
  },
  defaultVariants: { variant: "default", disabled: false },
});

export interface PromptInputModel {
  value: string;
  label: string;
  description?: string;
}

export interface PromptInputProps {
  /** The text, when you control it. */
  value?: string;
  onValueChange?: (value: string) => void;
  /** Called with the text and the files added since the last send, on Enter or Send. */
  onSubmit: (message: { text: string; files: File[] }) => void;
  /** "streaming" turns Send into Stop. */
  status?: "ready" | "streaming";
  onStop?: () => void;
  placeholder?: string;
  /** Attachments shown above the text; any at all enable Send. */
  attachments?: ReactNode;
  /** the files the app shows as attachments; when set, onSubmit sends exactly these */
  files?: File[];
  /** Shows "Attach files"; pasted files arrive here too. */
  onAttach?: (files: File[]) => void;
  /** The items of the "Tools" menu. */
  tools?: ReactNode;
  /** The models the app offers; shows the model menu. */
  models?: PromptInputModel[];
  /** The chosen model's value, when you control it. Defaults to the first model. */
  model?: string;
  onModelChange?: (value: string) => void;
  disabled?: boolean;
  /** A line under the input, such as why it is disabled. */
  note?: ReactNode;
  /** compact: one line until the text grows. */
  variant?: "default" | "compact";
  /** Limits the text and shows a counter. */
  maxLength?: number;
}
