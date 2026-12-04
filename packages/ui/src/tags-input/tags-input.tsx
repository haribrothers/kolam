"use client";

import { type ClipboardEvent, type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { type TagsInputProps, tagsInputStyles } from "./styles";

/**
 * Types free-form tags. Enter or a comma adds one, pasting "a, b, c" adds three, Backspace in the
 * empty input removes the last, and the arrow keys move between tags.
 */
export function TagsInput({
  value,
  defaultValue = [],
  onValueChange,
  max,
  validate,
  suggestions,
  defaultInputValue = "",
  placeholder = "Add tag",
  size,
  invalid,
  disabled,
  name,
  id,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  ...data
}: TagsInputProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultValue);
  const tags = value ?? uncontrolled;
  const [text, setText] = useState(defaultInputValue);
  const [error, setError] = useState<string | null>(null);
  const [duplicate, setDuplicate] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef<number | null>(null);
  const errorId = useId();
  const counterId = useId();
  const listId = useId();
  const full = max !== undefined && tags.length >= max;
  const styles = tagsInputStyles({ size, full });

  const commit = (next: string[]) => {
    if (value === undefined) setUncontrolled(next);
    onValueChange?.(next);
  };
  const clearError = () => {
    setError(null);
    setDuplicate(null);
  };

  /**
   * Adds each entry in order and stops at the first that can't be added, saying why. Returns the
   * entries left over, to keep in the input.
   */
  const add = (entries: string[]): string[] => {
    const next = [...tags];
    const pending = entries.map((entry) => entry.trim()).filter(Boolean);
    let problem: string | null = null;
    let existing = -1;
    let index = 0;
    for (; index < pending.length; index++) {
      const tag = pending[index] as string;
      existing = next.findIndex((t) => t.toLocaleLowerCase() === tag.toLocaleLowerCase());
      if (existing >= 0) {
        problem = `"${tag}" is already added`;
        break;
      }
      if (max !== undefined && next.length >= max) break;
      problem = validate?.(tag) ?? null;
      if (problem) break;
      next.push(tag);
    }
    if (next.length !== tags.length) commit(next);
    setError(problem);
    setDuplicate(problem && existing >= 0 ? existing : null);
    return pending.slice(index);
  };

  const remove = (index: number) => {
    commit(tags.filter((_, i) => i !== index));
    clearError();
  };

  const focusTag = (index: number) => {
    const buttons = Array.from(
      groupRef.current?.querySelectorAll<HTMLButtonElement>("[data-slot=tag-remove]") ?? [],
    );
    if (index >= 0 && index < buttons.length) buttons[index]?.focus();
    else inputRef.current?.focus();
  };
  // Focus moves after a removal has rendered.
  useEffect(() => {
    if (pendingFocus.current === null) return;
    focusTag(pendingFocus.current);
    pendingFocus.current = null;
  });

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const atStart = input.selectionStart === 0 && input.selectionEnd === 0;
    if ((event.key === "Enter" && text.trim()) || event.key === ",") {
      event.preventDefault();
      setText(add([text]).join(", "));
    } else if (event.key === "Backspace" && text === "" && tags.length > 0) {
      event.preventDefault();
      remove(tags.length - 1);
    } else if (event.key === "ArrowLeft" && atStart && tags.length > 0) {
      event.preventDefault();
      focusTag(tags.length - 1);
    }
  };

  const onTagKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      focusTag(Math.max(0, index - 1));
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      focusTag(index + 1);
    } else if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      remove(index);
      // Focus stays near: the tag before, the new first tag, or the input when none are left.
      pendingFocus.current = index > 0 ? index - 1 : 0;
    }
  };

  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData("text");
    if (!/[,\n]/.test(pasted)) return;
    event.preventDefault();
    setText(add(`${text}${pasted}`.split(/[,\n]/)).join(", "));
  };

  const describedBy =
    [ariaDescribedBy, error ? errorId : undefined, max !== undefined ? counterId : undefined]
      .filter(Boolean)
      .join(" ") || undefined;
  const offered = suggestions?.filter(
    (s) => !tags.some((t) => t.toLocaleLowerCase() === s.toLocaleLowerCase()),
  );

  return (
    <div data-slot="tags-input" className={styles.root({ className })}>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: a click on the field's empty space puts the caret in the input, which takes the keyboard */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: as above */}
      <div
        ref={groupRef}
        data-slot="tags-input-group"
        className={styles.group()}
        onClick={(event) => {
          if (event.target === event.currentTarget) inputRef.current?.focus();
        }}
      >
        {tags.map((tag, index) => (
          <span
            key={tag}
            data-slot="tag"
            data-duplicate={duplicate === index ? "" : undefined}
            className={styles.tag()}
          >
            <span className={styles.tagLabel()}>{tag}</span>
            <button
              type="button"
              tabIndex={-1}
              data-slot="tag-remove"
              aria-label={`Remove ${tag}`}
              disabled={disabled}
              className={styles.remove()}
              onClick={() => {
                remove(index);
                inputRef.current?.focus();
              }}
              onKeyDown={(event) => onTagKeyDown(event, index)}
            >
              <RemoveIcon />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          id={id}
          type="text"
          data-slot="tags-input-input"
          className={styles.input()}
          value={text}
          placeholder={full ? undefined : placeholder}
          disabled={disabled}
          list={offered?.length ? listId : undefined}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={describedBy}
          aria-invalid={invalid || error !== null || undefined}
          onChange={(event) => {
            const next = event.target.value;
            if (error) clearError();
            // Picking from the browser's suggestion list adds the tag at once.
            const inputType = (event.nativeEvent as InputEvent).inputType;
            if (offered?.includes(next) && (!inputType || inputType === "insertReplacementText")) {
              setText(add([next]).join(", "));
            } else {
              setText(next);
            }
          }}
          onKeyDown={onInputKeyDown}
          onPaste={onPaste}
          {...data}
        />
        {offered?.length ? (
          <datalist id={listId}>
            {offered.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        ) : null}
      </div>
      <div aria-live="polite" className="empty:hidden">
        {error ? (
          <p id={errorId} data-slot="tags-input-error" className={styles.error()}>
            <ErrorIcon />
            {error}
          </p>
        ) : null}
      </div>
      {max !== undefined ? (
        <p id={counterId} data-slot="tags-input-counter" className={styles.counter()}>
          {`${tags.length} of ${max} tags`}
        </p>
      ) : null}
      {name ? tags.map((tag) => <input key={tag} type="hidden" name={name} value={tag} />) : null}
    </div>
  );
}

function RemoveIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  );
}

function ErrorIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M15 9l-6 6M9 9l6 6" />
    </svg>
  );
}
