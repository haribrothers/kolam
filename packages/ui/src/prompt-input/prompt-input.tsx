"use client";

import {
  Children,
  type ClipboardEvent,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { shareRef } from "../../system/share-ref";
import { Button } from "../button";
import { DropdownMenu, DropdownMenuRadioGroup, DropdownMenuRadioItem } from "../dropdown-menu";
import { Icon } from "../icon";
import { Textarea } from "../textarea";
import { Tooltip } from "../tooltip";
import {
  type PromptInputMention,
  type PromptInputProps,
  promptInputStyles,
  promptMatches,
  promptQuery,
} from "./styles";

const PaperclipIcon = () => <Icon name="paperclip" />;
const PlusIcon = () => <Icon name="plus" />;
const ToolsIcon = () => <Icon name="sliders" />;
const ChevronIcon = () => <Icon name="chevron-down" />;
const SendIcon = () => <Icon name="arrow-up" />;
const StopIcon = () => <Icon name="stop" fill="currentColor" />;

/** A row of the open list, and what picking it puts in the text. */
interface Offer {
  id: string;
  label: string;
  description?: string;
  icon?: ReactNode;
  insert: string;
  mention?: PromptInputMention;
}

/** A piece of the text with a tint under each mention in it. */
function tinted(text: string, mentions: PromptInputMention[], className: string): ReactNode[] {
  let pieces: (string | ReactElement)[] = [text];
  for (const { id, label } of mentions) {
    pieces = pieces.flatMap((piece, at) =>
      typeof piece !== "string"
        ? [piece]
        : piece.split(`@${label}`).flatMap((part, index) =>
            index === 0
              ? [part]
              : [
                  <span
                    key={`${id}-${at}-${index}`}
                    data-slot="prompt-input-mention"
                    className={className}
                  >
                    @{label}
                  </span>,
                  part,
                ],
          ),
    );
  }
  return pieces;
}

/**
 * Where people write to an assistant: the text grows from one line to eight, Enter sends and
 * Shift + Enter adds a line. Files, tools and the model menu show when the app passes them; while a
 * reply streams, Send becomes Stop. "@" offers the app's `mentions` and a first "/" its `commands`.
 */
export function PromptInput({
  value,
  onValueChange,
  onSubmit,
  status = "ready",
  onStop,
  placeholder = "Ask anything",
  attachments,
  files: shownFiles,
  onAttach,
  tools,
  models,
  model,
  onModelChange,
  toolbar,
  toolbarEnd,
  attachPlacement = "toolbar",
  mentions,
  commands,
  requireText = false,
  inputRef,
  disabled = false,
  note,
  variant = "default",
  maxLength,
  countFrom,
  className,
}: PromptInputProps & { children?: ReactNode; className?: string }) {
  const id = useId();
  const files = useRef<HTMLInputElement>(null);
  const [ownText, setOwnText] = useState("");
  const [ownModel, setOwnModel] = useState(models?.[0]?.value ?? "");
  // The files added through this input since the last send, used when the app passes no `files`.
  const added = useRef<File[]>([]);
  const text = value ?? ownText;
  const chosen = model ?? (ownModel || models?.[0]?.value);
  const current = models?.find((item) => item.value === chosen) ?? models?.[0];
  const streaming = status === "streaming";
  const hasAttachments = Children.toArray(attachments).length > 0;
  const canSend =
    !disabled && !streaming && (text.trim() !== "" || (hasAttachments && !requireText));
  const offers = Boolean(mentions?.length || commands?.length);
  const styles = promptInputStyles({
    variant,
    disabled,
    offers,
    ended: Boolean(toolbarEnd),
    start: attachPlacement === "start",
  });

  const listId = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const mirror = useRef<HTMLDivElement>(null);
  const caretMark = useRef<HTMLSpanElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [caret, setCaret] = useState(text.length);
  const [picked, setPicked] = useState<PromptInputMention[]>([]);
  const [active, setActive] = useState(0);
  // Where the "@" or "/" was whose list was closed with Escape or by leaving the field.
  const [closedAt, setClosedAt] = useState<number>();
  const [listAt, setListAt] = useState<CSSProperties>({});
  const nextCaret = useRef<number | undefined>(undefined);

  const query = offers
    ? promptQuery(text, caret, {
        mentions: Boolean(mentions?.length),
        commands: Boolean(commands?.length),
      })
    : null;
  const offered: Offer[] =
    !query || query.start === closedAt
      ? []
      : query.kind === "mention"
        ? (mentions ?? [])
            .filter((mention) => promptMatches(mention.label, query.query))
            .slice(0, 8)
            .map((mention) => ({
              id: mention.id,
              label: mention.label,
              icon: mention.icon,
              insert: `@${mention.label}`,
              mention,
            }))
        : (commands ?? [])
            .filter((command) => promptMatches(command.name, query.query))
            .map((command) => ({
              id: command.name,
              label: `/${command.name}`,
              description: command.description,
              insert: `/${command.name}`,
            }));
  const listOpen = offered.length > 0;
  const highlighted = offered[Math.min(active, offered.length - 1)];
  const optionId = (offer: Offer) => `${listId}-${offer.id}`;
  // Only mentions whose chip is still in the text count.
  const present = picked.filter((mention) => text.includes(`@${mention.label}`));

  // The caret goes where putting one in, or taking one out, left it, once the text is in the field.
  useLayoutEffect(() => {
    const at = nextCaret.current;
    if (at === undefined || !field.current) return;
    nextCaret.current = undefined;
    field.current.setSelectionRange(at, at);
  });

  // The list opens under the caret, or over it when the window ends first. The copy behind the
  // field says where the caret is.
  useLayoutEffect(() => {
    const mark = caretMark.current;
    const copy = mirror.current;
    if (!listOpen || !mark || !copy || !list.current) return;
    const rtl = getComputedStyle(copy).direction === "rtl";
    const start = rtl ? copy.offsetWidth - mark.offsetLeft : mark.offsetLeft;
    const room = Math.max(0, copy.offsetWidth - list.current.offsetWidth);
    const top = mark.offsetTop - copy.scrollTop;
    const bottom = top + mark.offsetHeight;
    const height = list.current.offsetHeight + 8;
    const box = copy.getBoundingClientRect();
    const over = box.top + bottom + height > window.innerHeight && box.top + top > height;
    setListAt({
      insetInlineStart: Math.min(room, Math.max(0, start - 8)),
      ...(over ? { bottom: copy.offsetHeight - top + 4 } : { top: bottom + 4 }),
    });
  }, [listOpen, offered.length, caret, text]);

  // The option the arrow keys are on stays in view.
  const highlightedId = highlighted && optionId(highlighted);
  useLayoutEffect(() => {
    if (highlightedId)
      document.getElementById(highlightedId)?.scrollIntoView?.({ block: "nearest" });
  }, [highlightedId]);

  const setText = (next: string) => {
    if (value === undefined) setOwnText(next);
    onValueChange?.(next);
  };
  /** Changes the text from here rather than by typing, and says where the caret goes. */
  const rewrite = (next: string, at: number) => {
    nextCaret.current = at;
    setCaret(at);
    setText(next);
  };
  const insert = (offer: Offer) => {
    if (!query) return;
    const { mention } = offer;
    if (mention) setPicked((all) => [...all.filter((item) => item.id !== mention.id), mention]);
    setActive(0);
    rewrite(
      `${text.slice(0, query.start)}${offer.insert} ${text.slice(caret)}`,
      query.start + offer.insert.length + 1,
    );
  };
  /** The keys the open list takes: the arrows, Enter or Tab to pick, Escape to close. */
  const listKey = (event: KeyboardEvent<HTMLTextAreaElement>): boolean => {
    if (!highlighted || event.nativeEvent.isComposing) return false;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((offered.indexOf(highlighted) + step + offered.length) % offered.length);
    } else if ((event.key === "Enter" || event.key === "Tab") && !event.shiftKey) {
      insert(highlighted);
    } else if (event.key === "Escape") {
      setClosedAt(query?.start);
    } else return false;
    return true;
  };
  /** Backspace right after a mention takes all of it, with the space after it. */
  const removeMention = (target: HTMLTextAreaElement): boolean => {
    const at = target.selectionStart;
    if (at !== target.selectionEnd) return false;
    const before = text.slice(0, at);
    const mention = present.find(({ label }) => before.replace(/ $/, "").endsWith(`@${label}`));
    if (!mention) return false;
    const start = before.replace(/ $/, "").length - mention.label.length - 1;
    setPicked((all) => all.filter((item) => item !== mention));
    rewrite(text.slice(0, start) + text.slice(at), start);
    return true;
  };
  const attach = (list: File[]) => {
    if (list.length === 0 || !onAttach) return;
    added.current = [...added.current, ...list];
    onAttach(list);
  };
  const send = () => {
    if (!canSend) return;
    onSubmit({
      text,
      files: shownFiles ?? added.current,
      ...(mentions ? { mentions: present } : {}),
    });
    added.current = [];
    setPicked([]);
    setCaret(0);
    setText("");
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    send();
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (listKey(event) || (event.key === "Backspace" && removeMention(event.currentTarget))) {
      event.preventDefault();
      return;
    }
    if (event.key !== "Enter" || event.shiftKey) return;
    // Enter that picks a word in an input method never sends.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    send();
  };
  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const pasted = Array.from(event.clipboardData.files);
    if (pasted.length === 0 || !onAttach) return;
    event.preventDefault();
    attach(pasted);
  };
  const pickModel = (next: string) => {
    if (model === undefined) setOwnModel(next);
    onModelChange?.(next);
  };

  const startAttach = attachPlacement === "start";
  const attachButton = onAttach ? (
    <>
      <input
        ref={files}
        type="file"
        multiple
        hidden
        tabIndex={-1}
        disabled={disabled}
        data-slot="prompt-input-file"
        onChange={(event) => {
          attach(Array.from(event.currentTarget.files ?? []));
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
          className={startAttach ? styles.attachStart() : styles.tool()}
          onClick={() => files.current?.click()}
        >
          {startAttach ? <PlusIcon /> : <PaperclipIcon />}
        </Button>
      </Tooltip>
    </>
  ) : null;
  const ownCounter = maxLength !== undefined && countFrom !== undefined;
  const left = maxLength === undefined ? 0 : maxLength - text.length;

  return (
    <div data-slot="prompt-input-root" className={styles.root({ className })}>
      <form
        data-slot="prompt-input"
        data-variant={variant}
        data-disabled={disabled ? "" : undefined}
        aria-disabled={disabled || undefined}
        onSubmit={handleSubmit}
        className={styles.box()}
      >
        {hasAttachments ? (
          <div data-slot="prompt-input-attachments" className={styles.attachments()}>
            {attachments}
          </div>
        ) : null}
        {startAttach ? attachButton : null}
        <div key="field" className={styles.fieldRoot()}>
          <label htmlFor={id} className="sr-only">
            Message
          </label>
          {offers ? (
            <div
              ref={mirror}
              aria-hidden="true"
              data-slot="prompt-input-mirror"
              className={styles.mirror()}
            >
              {tinted(text.slice(0, caret), present, styles.mention())}
              <span ref={caretMark}>{"\u200b"}</span>
              {tinted(text.slice(caret), present, styles.mention())}
              {/* A last empty line still takes its height. */}
              {"\u200b"}
            </div>
          ) : null}
          <Textarea
            ref={shareRef(field, inputRef)}
            id={id}
            autoGrow
            minRows={1}
            maxRows={8}
            value={text}
            onChange={(event) => {
              setText(event.currentTarget.value);
              setCaret(event.currentTarget.selectionStart);
              setActive(0);
              // A list closed with Escape is offered again at the next "@" or "/".
              if (!query) setClosedAt(undefined);
            }}
            {...(offers
              ? {
                  // A textarea can't take the combobox role, so it stays a text box that points at
                  // the list it fills and at the option the arrow keys are on.
                  "aria-autocomplete": "list" as const,
                  "aria-controls": listOpen ? listId : undefined,
                  "aria-activedescendant": highlightedId,
                  onSelect: (event) => setCaret(event.currentTarget.selectionStart),
                  onScroll: (event) => {
                    if (mirror.current) mirror.current.scrollTop = event.currentTarget.scrollTop;
                  },
                  onBlur: () => setClosedAt(query?.start),
                  onFocus: () => setClosedAt(undefined),
                }
              : {})}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={placeholder}
            disabled={disabled}
            maxLength={maxLength}
            showCount={ownCounter ? false : undefined}
            submitOnModEnter={false}
          />
          {listOpen ? (
            <div
              ref={list}
              id={listId}
              role="listbox"
              aria-label={query?.kind === "command" ? "Commands" : "Mention"}
              data-slot="prompt-input-list"
              style={listAt}
              className={styles.list()}
            >
              {offered.map((offer) => (
                <div
                  key={offer.id}
                  id={optionId(offer)}
                  role="option"
                  // The field keeps focus and handles the keys, as a combobox does.
                  tabIndex={-1}
                  aria-selected={offer === highlighted}
                  onMouseDown={(event) => {
                    // Keeps focus in the field.
                    event.preventDefault();
                    insert(offer);
                  }}
                  className={styles.option()}
                >
                  {offer.icon}
                  <span className={styles.optionName()}>{offer.label}</span>
                  {offer.description ? (
                    <span className={styles.optionDescription()}>{offer.description}</span>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </div>
        {ownCounter && text.length > countFrom ? (
          <p data-slot="prompt-input-counter" className={styles.counter()}>
            <span aria-hidden="true">
              {text.length.toLocaleString("en-US")} / {maxLength.toLocaleString("en-US")}
            </span>
            {/* Said each hundred characters, not on every key. */}
            <span role="status" className="sr-only">
              {left > 0
                ? `Under ${(Math.floor(left / 100) + 1) * 100} characters left`
                : "No characters left"}
            </span>
          </p>
        ) : null}
        <div data-slot="prompt-input-toolbar" className={styles.toolbar()}>
          {startAttach ? null : attachButton}
          {tools ? (
            <DropdownMenu
              align="start"
              side="top"
              trigger={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Tools"
                  disabled={disabled}
                  className={styles.tool()}
                >
                  <ToolsIcon />
                </Button>
              }
            >
              {tools}
            </DropdownMenu>
          ) : null}
          {models && models.length > 0 && current ? (
            <DropdownMenu
              align="start"
              side="top"
              trigger={
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`Model: ${current.label}`}
                  disabled={disabled}
                  data-prompt-model=""
                  className={styles.model()}
                  endIcon={<ChevronIcon />}
                >
                  {current.label}
                </Button>
              }
            >
              <DropdownMenuRadioGroup label="Model" value={current.value} onValueChange={pickModel}>
                {models.map((item) => (
                  <DropdownMenuRadioItem key={item.value} value={item.value} label={item.label}>
                    <span className={styles.modelItem()}>
                      {item.label}
                      {item.description ? (
                        <span className={styles.modelDescription()}>{item.description}</span>
                      ) : null}
                    </span>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenu>
          ) : null}
          {toolbar ? (
            <div data-slot="prompt-input-tools" className={styles.slot()}>
              {toolbar}
            </div>
          ) : null}
          {toolbarEnd ? (
            <div data-slot="prompt-input-end" className={styles.slotEnd()}>
              {toolbarEnd}
            </div>
          ) : null}
          {streaming ? (
            <Button
              type="button"
              size="icon"
              aria-label="Stop the reply"
              data-prompt-send="stop"
              disabled={disabled}
              className={styles.send()}
              onClick={() => onStop?.()}
            >
              <StopIcon />
            </Button>
          ) : (
            <Button
              type="submit"
              size="icon"
              aria-label="Send message"
              data-prompt-send="send"
              disabled={!canSend}
              className={styles.send()}
            >
              <SendIcon />
            </Button>
          )}
        </div>
      </form>
      {note ? (
        <p data-slot="prompt-input-note" className={styles.note()}>
          {note}
        </p>
      ) : null}
      {offers ? (
        <span role="status" className="sr-only">
          {listOpen ? `${offered.length} ${offered.length === 1 ? "match" : "matches"}` : ""}
        </span>
      ) : null}
    </div>
  );
}
