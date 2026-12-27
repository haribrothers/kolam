import type { ReactNode, Ref } from "react";
import { tv } from "tailwind-variants";
import { fieldFocusWithin, overlaySurface } from "../../system/control";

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
    // The app's own controls: after the menus, and beside Send.
    slot: "flex min-w-0 items-center gap-1",
    slotEnd: "ms-auto flex min-w-0 shrink-0 items-center gap-1",
    // The round plus in front of the text, as tall as one line of it.
    attachStart:
      "size-9! rounded-full! bg-muted text-foreground hover:bg-muted-hover [&_svg]:size-4",
    counter: "px-2 text-end text-muted-foreground text-xs tabular-nums",
    // A copy of the text behind the text area. It draws the tint under each mention and marks where
    // the caret is, so it is set exactly like the text over it.
    mirror:
      "pointer-events-none absolute inset-0 overflow-hidden whitespace-pre-wrap break-words px-2 py-1.5 text-sm text-transparent leading-5",
    mention: "rounded-xs bg-accent-subtle ring-2 ring-accent-subtle",
    list: [
      "absolute z-(--z-dropdown) max-h-72 w-72 max-w-full overflow-y-auto rounded-overlay p-1 text-sm",
      overlaySurface,
    ],
    option:
      "flex min-h-8 cursor-pointer items-center gap-2 rounded-control px-2 text-foreground aria-selected:bg-hover pointer-coarse:min-h-touch-min [&_svg]:shrink-0 [&_svg]:text-muted-foreground",
    optionName: "shrink-0",
    optionDescription: "min-w-0 truncate text-muted-foreground text-xs",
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
    // The plus, one line of text and Send are equally tall, so the text sits level with them. On
    // touch screens the buttons are the full touch size.
    start: {
      true: { fieldRoot: "my-0.5 pointer-coarse:my-1.5", send: "size-9!" },
    },
    // Something the app put beside Send has taken the free space before it.
    ended: { true: { send: "ms-0" } },
    offers: { true: { fieldRoot: "relative [&_textarea]:relative" } },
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

/** Someone or something "@" offers, such as a person or a file. */
export interface PromptInputMention {
  id: string;
  /** What shows after the "@", such as "Asha Rao". */
  label: string;
  /** Shown before the label in the list. */
  icon?: ReactNode;
}

export interface PromptInputCommand {
  /** What is typed after the "/", such as "review". */
  name: string;
  /** What it does, in a few words. */
  description?: string;
}

export interface PromptInputProps {
  /** The text, when you control it. */
  value?: string;
  onValueChange?: (value: string) => void;
  /** Called with the text and the files added since the last send, on Enter or Send; with `mentions`, also with the ones in the text. */
  onSubmit: (message: { text: string; files: File[]; mentions?: PromptInputMention[] }) => void;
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
  /** A row of your own controls after Attach files and the menus, such as toggles. */
  toolbar?: ReactNode;
  /** Your own controls just before Send, such as how full the context is. */
  toolbarEnd?: ReactNode;
  /** start: Attach files is a round plus in front of the text, for the compact variant on a phone. Default toolbar. */
  attachPlacement?: "toolbar" | "start";
  /** The people and files that "@" offers. Enter or Tab puts one in, and one Backspace takes it out. Without them "@" is a plain character. */
  mentions?: PromptInputMention[];
  /** The commands that "/" offers when it is typed first. Enter or Tab puts one in. */
  commands?: PromptInputCommand[];
  /** Send needs text: attachments alone don't enable it. */
  requireText?: boolean;
  /** The text area, such as to focus it when a new chat starts. */
  inputRef?: Ref<HTMLTextAreaElement>;
  disabled?: boolean;
  /** A line under the input, such as why it is disabled. */
  note?: ReactNode;
  /** compact: one line until the text grows. */
  variant?: "default" | "compact";
  /** Limits the text and shows a counter. */
  maxLength?: number;
  /** The counter shows only from this many characters. Without it, it always shows with `maxLength`. */
  countFrom?: number;
}

/** What is being typed for a list: where its "@" or "/" is, and the letters after it. */
export interface PromptInputQuery {
  kind: "mention" | "command";
  start: number;
  query: string;
}

/** The "@" just before the caret, or the "/" the text starts with, while its word is being typed. */
export function promptQuery(
  text: string,
  caret: number,
  offers: { mentions: boolean; commands: boolean },
): PromptInputQuery | null {
  const before = text.slice(0, caret);
  const command = offers.commands ? /^\/(\S{0,32})$/.exec(before) : null;
  if (command) return { kind: "command", start: 0, query: command[1] ?? "" };
  const mention = offers.mentions ? /(?:^|\s)@([^\s@]{0,32})$/.exec(before) : null;
  if (!mention) return null;
  const query = mention[1] ?? "";
  return { kind: "mention", start: caret - query.length - 1, query };
}

/** Whether a word of the label starts with what was typed: "as" finds "Asha Rao". */
export function promptMatches(label: string, query: string): boolean {
  const typed = query.toLowerCase();
  return label
    .toLowerCase()
    .split(/[\s._/-]+/)
    .some((word) => word.startsWith(typed));
}
