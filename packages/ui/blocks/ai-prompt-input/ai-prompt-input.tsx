"use client";

import {
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Attachment } from "../../src/attachment";
import { Button } from "../../src/button";
import { Icon } from "../../src/icon";
import { Textarea } from "../../src/textarea";
import { Tooltip } from "../../src/tooltip";
import { AiContext, type AiContextProps } from "../ai-context/ai-context";
import { AiModelSelector, type AiModelSelectorProps } from "../ai-model-selector/ai-model-selector";
import { type Mention, type PromptAttachment, promptSample } from "./sample-data";

export type { Mention, PromptAttachment } from "./sample-data";

export interface PromptMessage {
  text: string;
  attachments: PromptAttachment[];
  /** The people and files mentioned with @, once each. */
  mentions: Mention[];
}

export interface AiPromptInputProps {
  /** The text, when you control it. */
  value?: string;
  onValueChange?: (value: string) => void;
  /** Called on Enter or Send with the text, the attachments and the mentions. */
  onSubmit?: (message: PromptMessage) => void;
  /** "streaming" turns Send into Stop. */
  status?: "ready" | "streaming";
  onStop?: () => void;
  placeholder?: string;
  /** Files shown above the text; any at all enable Send. */
  attachments?: PromptAttachment[];
  /** Shows a remove button on each attachment. */
  onRemoveAttachment?: (id: string) => void;
  /** Shows "Attach files"; pasted files arrive here too. */
  onAttach?: (files: File[]) => void;
  /** The model menu, with how hard it thinks when `onEffortChange` is given. */
  model?: Omit<AiModelSelectorProps, "size">;
  /** The context ring before Send. */
  context?: AiContextProps;
  /** Shows "Dictate". The app turns speech into text and puts it into the input. */
  onVoice?: (event: { state: "start" | "stop" }) => void;
  /** How loud the voice is, 0 to 1, while dictating; it sizes the ring around the mic. */
  voiceLevel?: number;
  /** People and files that "@" offers. Without them "@" is a plain character. */
  mentions?: Mention[];
  /** A line under the input. */
  note?: ReactNode;
  disabled?: boolean;
  className?: string;
}

// The text area and the copy of its text behind it, which draws the mention chips, share these
// so every chip sits right under its words.
const fieldText = "px-2 py-1.5 text-sm leading-5 whitespace-pre-wrap break-words";

/** The "@" being typed just before the caret, and what follows it. */
function mentionQuery(text: string, caret: number): { start: number; query: string } | null {
  const found = /(^|\s)@([^\s@]{0,32})$/.exec(text.slice(0, caret));
  if (!found) return null;
  return { start: caret - (found[2]?.length ?? 0) - 1, query: found[2] ?? "" };
}

/** Whether a word of the label starts with what was typed: "as" finds "Asha Rao". */
const matches = (mention: Mention, query: string) => {
  const typed = query.toLowerCase();
  return mention.label
    .toLowerCase()
    .split(/[\s._-]+/)
    .some((word) => word.startsWith(typed));
};

/**
 * Where people write to an assistant, with what they attach, the model, how full the context is
 * and their voice. Enter sends and Shift + Enter adds a line. "@" offers the people and files in
 * `mentions`: Enter or Tab puts one in as a chip that Backspace takes out in one step.
 */
export function AiPromptInput({
  value,
  onValueChange,
  onSubmit,
  status = "ready",
  onStop,
  placeholder = "Ask anything",
  attachments = promptSample.attachments,
  onRemoveAttachment,
  onAttach,
  model,
  context,
  onVoice,
  voiceLevel = 0,
  mentions,
  note = promptSample.note,
  disabled = false,
  className,
}: AiPromptInputProps) {
  const id = useId();
  const listId = useId();
  const fieldBox = useRef<HTMLDivElement>(null);
  const fieldOf = () => fieldBox.current?.querySelector("textarea") ?? null;
  const mirror = useRef<HTMLDivElement>(null);
  const caretMark = useRef<HTMLSpanElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [ownText, setOwnText] = useState(value === undefined ? promptSample.value : "");
  const text = value ?? ownText;
  const [caret, setCaret] = useState(text.length);
  const [chosen, setChosen] = useState<Mention[]>([]);
  const [active, setActive] = useState(0);
  const [dismissedAt, setDismissedAt] = useState<number>();
  const [dictating, setDictating] = useState(false);
  const [listAt, setListAt] = useState({ left: 0, top: 0 });
  const nextCaret = useRef<number | undefined>(undefined);

  const streaming = status === "streaming";
  const canSend = !disabled && !streaming && (text.trim() !== "" || attachments.length > 0);
  const query = mentions?.length ? mentionQuery(text, caret) : null;
  const offered =
    query && query.start !== dismissedAt
      ? (mentions ?? []).filter((mention) => matches(mention, query.query)).slice(0, 8)
      : [];
  const listOpen = offered.length > 0;
  const highlighted = offered[Math.min(active, offered.length - 1)];
  // Only mentions whose chip is still in the text count.
  const present = chosen.filter((mention) => text.includes(`@${mention.label}`));

  const setText = (next: string, at?: number) => {
    if (value === undefined) setOwnText(next);
    onValueChange?.(next);
    if (at !== undefined) {
      nextCaret.current = at;
      setCaret(at);
    }
  };

  // The caret goes where an insert or a removal left it, once the new text is in the field.
  useLayoutEffect(() => {
    const at = nextCaret.current;
    const field = fieldOf();
    if (at === undefined || !field) return;
    nextCaret.current = undefined;
    field.setSelectionRange(at, at);
  });

  // The list opens under the caret: the copy behind the field says where that is.
  useLayoutEffect(() => {
    if (!listOpen || !caretMark.current || !mirror.current) return;
    setListAt({
      left: caretMark.current.offsetLeft,
      top: caretMark.current.offsetTop + caretMark.current.offsetHeight - mirror.current.scrollTop,
    });
  }, [listOpen, caret, text]);

  const insert = (mention: Mention) => {
    if (!query) return;
    const chip = `@${mention.label} `;
    const next = text.slice(0, query.start) + chip + text.slice(caret);
    setChosen((list) => [...list.filter((item) => item.id !== mention.id), mention]);
    setActive(0);
    setText(next, query.start + chip.length);
  };

  const send = () => {
    if (!canSend) return;
    onSubmit?.({ text, attachments, mentions: present });
    setChosen([]);
    setText("", 0);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (listOpen) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const step = event.key === "ArrowDown" ? 1 : -1;
        setActive((index) => (index + step + offered.length) % offered.length);
        return;
      }
      if ((event.key === "Enter" && !event.shiftKey) || event.key === "Tab") {
        if (highlighted) {
          event.preventDefault();
          insert(highlighted);
        }
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        setDismissedAt(query?.start);
        return;
      }
    }
    if (event.key === "Backspace") {
      const target = event.currentTarget;
      if (target.selectionStart === target.selectionEnd) {
        const before = text.slice(0, target.selectionStart);
        const chip = present.find(
          (mention) =>
            before.endsWith(`@${mention.label}`) || before.endsWith(`@${mention.label} `),
        );
        if (chip) {
          // A chip goes in one step, with the space after it.
          event.preventDefault();
          const length = before.endsWith(" ") ? chip.label.length + 2 : chip.label.length + 1;
          const start = target.selectionStart - length;
          setChosen((list) => list.filter((item) => item.id !== chip.id));
          setText(text.slice(0, start) + text.slice(target.selectionStart), start);
          return;
        }
      }
    }
    if (event.key !== "Enter" || event.shiftKey) return;
    // Enter that picks a word in an input method never sends.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    send();
  };

  const onPaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const pasted = Array.from(event.clipboardData.files);
    if (pasted.length === 0 || !onAttach) return;
    event.preventDefault();
    onAttach(pasted);
  };

  const toggleVoice = () => {
    const next = !dictating;
    setDictating(next);
    onVoice?.({ state: next ? "start" : "stop" });
  };

  // The copy behind the field: the text, with a tint under each mention chip and a mark at the
  // caret for the list to open under.
  const behind: ReactNode[] = [];
  const pattern = present.length
    ? new RegExp(
        present
          .map((mention) => `@${mention.label}`.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
          .join("|"),
        "g",
      )
    : null;
  const shown = text.slice(0, caret);
  const rest = text.slice(caret);
  const draw = (part: string, key: string) => {
    if (!pattern) return [part];
    const out: ReactNode[] = [];
    let at = 0;
    for (const found of part.matchAll(pattern)) {
      const start = found.index ?? 0;
      out.push(part.slice(at, start));
      out.push(
        <span
          key={`${key}${start}`}
          data-slot="ai-prompt-input-mention"
          className="rounded-xs bg-accent-subtle ring-2 ring-accent-subtle"
        >
          {found[0]}
        </span>,
      );
      at = start + found[0].length;
    }
    out.push(part.slice(at));
    return out;
  };
  behind.push(...draw(shown, "a"));
  behind.push(<span key="caret" ref={caretMark} />);
  behind.push(...draw(rest, "b"));
  // A last empty line still takes its height.
  behind.push("\u200b");

  return (
    <div data-slot="ai-prompt-input" className={`flex w-full flex-col gap-2 ${className ?? ""}`}>
      <form
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          send();
        }}
        aria-disabled={disabled || undefined}
        className={[
          "flex min-w-0 flex-col gap-1 rounded-2xl border-[length:var(--field-border-width,var(--border-width-control,1px))] border-[color:var(--field-border-color,var(--border-color-control,var(--input)))] bg-[var(--field-bg,var(--surface))] p-2",
          "transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard",
          "[--tw-ring-shadow:inset_0_0_#0000] focus-within:border-ring focus-within:[--tw-ring-shadow:var(--field-focus-halo,var(--focus-halo))]",
          disabled ? "opacity-(--opacity-disabled)" : "",
        ].join(" ")}
      >
        {attachments.length > 0 ? (
          <ul aria-label="Attachments" className="flex flex-wrap items-start gap-2 px-1 pt-1">
            {attachments.map((file) => (
              <li key={file.id} className="flex max-w-full">
                <Attachment
                  name={file.name}
                  detail={file.detail}
                  kind={file.kind}
                  src={file.src}
                  progress={file.progress}
                  error={file.error}
                  onRemove={onRemoveAttachment ? () => onRemoveAttachment(file.id) : undefined}
                />
              </li>
            ))}
          </ul>
        ) : null}
        <div
          ref={fieldBox}
          className={[
            "relative min-w-0",
            // The text area draws no box of its own: the form around it is the field.
            "[&_textarea]:relative [&_textarea]:border-0 [&_textarea]:bg-transparent [&_textarea]:shadow-none",
            "[&_textarea]:focus:[--tw-ring-shadow:0_0_#0000] [&_textarea]:disabled:opacity-100",
            `[&_textarea]:px-2 [&_textarea]:py-1.5`,
          ].join(" ")}
        >
          <label htmlFor={id} className="sr-only">
            Message
          </label>
          <div
            ref={mirror}
            aria-hidden="true"
            data-slot="ai-prompt-input-mirror"
            className={`pointer-events-none absolute inset-0 overflow-hidden text-transparent ${fieldText}`}
          >
            {behind}
          </div>
          <Textarea
            id={id}
            autoGrow
            minRows={1}
            maxRows={8}
            value={text}
            placeholder={placeholder}
            disabled={disabled}
            submitOnModEnter={false}
            // A textarea can't take the combobox role, so it stays a text box that points at the
            // list it fills and at the option the arrow keys are on.
            aria-autocomplete={mentions?.length ? "list" : undefined}
            aria-controls={listOpen ? listId : undefined}
            aria-activedescendant={
              listOpen && highlighted ? `${listId}-${highlighted.id}` : undefined
            }
            onChange={(event) => {
              setText(event.currentTarget.value);
              setCaret(event.currentTarget.selectionStart);
              setActive(0);
            }}
            onSelect={(event) => setCaret(event.currentTarget.selectionStart)}
            onScroll={(event) => {
              if (mirror.current) mirror.current.scrollTop = event.currentTarget.scrollTop;
            }}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            onBlur={() => setDismissedAt(query?.start)}
            onFocus={() => setDismissedAt(undefined)}
          />
          {listOpen ? (
            <div
              id={listId}
              role="listbox"
              aria-label="Mention"
              style={{ insetInlineStart: Math.max(0, listAt.left - 8), top: listAt.top + 4 }}
              className="absolute z-(--z-dropdown) w-56 rounded-overlay border border-border bg-popover p-1 text-sm shadow-overlay"
            >
              {offered.map((mention) => (
                <div
                  key={mention.id}
                  id={`${listId}-${mention.id}`}
                  role="option"
                  // The field keeps focus and handles the keys, as a combobox does.
                  tabIndex={-1}
                  aria-selected={mention === highlighted}
                  onMouseDown={(event) => {
                    // Keeps focus in the field.
                    event.preventDefault();
                    insert(mention);
                  }}
                  className="flex min-h-8 cursor-pointer items-center gap-2 rounded-control px-2 text-foreground aria-selected:bg-hover pointer-coarse:min-h-touch-min"
                >
                  <Icon
                    name={mention.kind === "file" ? "file" : "user"}
                    size="sm"
                    className="shrink-0 text-muted-foreground"
                  />
                  <span className="truncate">{mention.label}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
        <div className="flex min-w-0 items-center gap-1">
          {onAttach ? (
            <>
              <input
                ref={fileInput}
                type="file"
                multiple
                hidden
                tabIndex={-1}
                disabled={disabled}
                onChange={(event) => {
                  const picked = Array.from(event.currentTarget.files ?? []);
                  if (picked.length > 0) onAttach(picked);
                  event.currentTarget.value = "";
                }}
              />
              <Tooltip content="Attach files">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Attach files"
                  disabled={disabled}
                  onClick={() => fileInput.current?.click()}
                  className="size-7! text-muted-foreground hover:text-foreground"
                >
                  <Icon name="paperclip" />
                </Button>
              </Tooltip>
            </>
          ) : null}
          {model ? <AiModelSelector {...model} size="sm" /> : null}
          <span className="ms-auto" />
          {context ? <AiContext {...context} /> : null}
          {onVoice ? (
            <Tooltip content={dictating ? "Stop dictating" : "Dictate"}>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={dictating ? "Stop dictating" : "Dictate"}
                data-dictating={dictating ? "" : undefined}
                disabled={disabled}
                onClick={toggleVoice}
                className="relative size-8! rounded-full! text-muted-foreground hover:text-foreground data-dictating:text-accent-text"
              >
                {dictating ? (
                  <span
                    aria-hidden="true"
                    data-slot="ai-prompt-input-level"
                    style={{
                      transform: `scale(${1 + Math.min(1, Math.max(0, voiceLevel)) * 0.3})`,
                    }}
                    className="absolute inset-0.5 rounded-full border-[length:var(--ai-prompt-input-level-width,2px)] border-accent transition-transform duration-(--duration-fast) ease-standard motion-reduce:transform-none! motion-reduce:transition-none"
                  />
                ) : null}
                <Icon name="mic" />
              </Button>
            </Tooltip>
          ) : null}
          {streaming ? (
            <Button
              type="button"
              size="icon"
              aria-label="Stop the reply"
              disabled={disabled}
              onClick={() => onStop?.()}
              className="size-8! rounded-full! [&_svg]:size-4"
            >
              <Icon name="stop" fill="currentColor" />
            </Button>
          ) : (
            <Button
              type="submit"
              size="icon"
              aria-label="Send message"
              disabled={!canSend}
              className="size-8! rounded-full! [&_svg]:size-4"
            >
              <Icon name="arrow-up" />
            </Button>
          )}
        </div>
      </form>
      {note ? <p className="px-1 text-muted-foreground text-xs">{note}</p> : null}
      <span role="status" className="sr-only">
        {listOpen ? `${offered.length} ${offered.length === 1 ? "match" : "matches"}` : ""}
      </span>
    </div>
  );
}
