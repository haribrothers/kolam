"use client";

import {
  Children,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  useId,
  useRef,
  useState,
} from "react";
import { Button } from "../button";
import { DropdownMenu, DropdownMenuRadioGroup, DropdownMenuRadioItem } from "../dropdown-menu";
import { Textarea } from "../textarea";
import { Tooltip } from "../tooltip";
import { type PromptInputProps, promptInputStyles } from "./styles";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const PaperclipIcon = () => (
  <Icon>
    <path d="M21 11.5l-8.6 8.6a5 5 0 0 1-7.1-7.1l8.6-8.6a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9" />
  </Icon>
);
const ToolsIcon = () => (
  <Icon>
    <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
    <circle cx="16" cy="7" r="2" />
    <circle cx="10" cy="17" r="2" />
  </Icon>
);
const ChevronIcon = () => (
  <Icon>
    <path d="M6 9l6 6 6-6" />
  </Icon>
);
const SendIcon = () => (
  <Icon>
    <path d="M12 19V5M6 11l6-6 6 6" />
  </Icon>
);
function StopIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="7" y="7" width="10" height="10" rx="1.5" />
    </svg>
  );
}

/**
 * Where people write to an assistant: the text grows from one line to eight, Enter sends and
 * Shift + Enter adds a line. Files, tools and the model menu show when the app passes them; while a
 * reply streams, Send becomes Stop.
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
  disabled = false,
  note,
  variant = "default",
  maxLength,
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
  const canSend = !disabled && !streaming && (text.trim() !== "" || hasAttachments);
  const styles = promptInputStyles({ variant, disabled });

  const setText = (next: string) => {
    if (value === undefined) setOwnText(next);
    onValueChange?.(next);
  };
  const attach = (list: File[]) => {
    if (list.length === 0 || !onAttach) return;
    added.current = [...added.current, ...list];
    onAttach(list);
  };
  const send = () => {
    if (!canSend) return;
    onSubmit({ text, files: shownFiles ?? added.current });
    added.current = [];
    setText("");
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    send();
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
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
        <div className={styles.fieldRoot()}>
          <label htmlFor={id} className="sr-only">
            Message
          </label>
          <Textarea
            id={id}
            autoGrow
            minRows={1}
            maxRows={8}
            value={text}
            onChange={(event) => setText(event.currentTarget.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={placeholder}
            disabled={disabled}
            maxLength={maxLength}
            submitOnModEnter={false}
          />
        </div>
        <div data-slot="prompt-input-toolbar" className={styles.toolbar()}>
          {onAttach ? (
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
                  className={styles.tool()}
                  onClick={() => files.current?.click()}
                >
                  <PaperclipIcon />
                </Button>
              </Tooltip>
            </>
          ) : null}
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
    </div>
  );
}
