"use client";

import {
  type ChangeEvent,
  type KeyboardEvent,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { shareRef } from "../../system/share-ref";
import { type TextareaProps, textareaStyles } from "./styles";

/** The counter is announced only once the value reaches this share of `maxLength`. */
const ANNOUNCE_AT = 0.9;

/**
 * Several lines of text. Enter adds a line; Cmd/Ctrl + Enter submits the form. With `autoGrow`
 * it grows from `minRows` to `maxRows` and then scrolls.
 */
export function Textarea({
  autoGrow = false,
  minRows = 3,
  maxRows = 12,
  showCount,
  invalid,
  submitOnModEnter = true,
  maxLength,
  value,
  defaultValue,
  onChange,
  onKeyDown,
  className,
  "aria-invalid": ariaInvalid,
  ref: outerRef,
  ...props
}: TextareaProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [uncontrolledLength, setUncontrolledLength] = useState(
    () => String(defaultValue ?? "").length,
  );
  const length = value === undefined ? uncontrolledLength : String(value).length;
  const counted = showCount ?? maxLength !== undefined;
  const styles = textareaStyles({
    autoGrow,
    over: maxLength !== undefined && length > maxLength,
  });

  const refit = useCallback(() => {
    const el = ref.current;
    if (!el || !autoGrow) return;
    const style = getComputedStyle(el);
    const line = Number.parseFloat(style.lineHeight);
    if (!Number.isFinite(line)) return;
    const padding = Number.parseFloat(style.paddingTop) + Number.parseFloat(style.paddingBottom);
    const border =
      Number.parseFloat(style.borderTopWidth) + Number.parseFloat(style.borderBottomWidth);
    el.style.height = "auto";
    const content = el.scrollHeight - padding;
    const lines = Math.min(maxRows, Math.max(minRows, Math.ceil(content / line - 0.01)));
    el.style.height = `${lines * line + padding + border}px`;
    el.style.overflowY = content > maxRows * line ? "auto" : "hidden";
  }, [autoGrow, minRows, maxRows]);

  // Refit whenever the value, or the row limits, change.
  useLayoutEffect(refit, [refit, value]);

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    if (value === undefined) setUncontrolledLength(event.currentTarget.value.length);
    onChange?.(event);
    refit();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || !submitOnModEnter) return;
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey) && event.currentTarget.form) {
      event.preventDefault();
      event.currentTarget.form.requestSubmit();
    }
  };

  const field = (
    <textarea
      {...props}
      ref={shareRef(ref, outerRef)}
      rows={minRows}
      value={value}
      defaultValue={defaultValue}
      maxLength={maxLength}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      aria-invalid={invalid || ariaInvalid || undefined}
      data-slot="textarea"
      className={styles.field({ className: counted ? undefined : className })}
    />
  );
  if (!counted) return field;

  const announce = maxLength !== undefined && length >= maxLength * ANNOUNCE_AT;
  return (
    <div data-slot="textarea-root" className={styles.root({ className })}>
      {field}
      <span aria-hidden="true" className={styles.counter()}>
        {maxLength === undefined ? length : `${length} / ${maxLength}`}
      </span>
      <span aria-live="polite" className="sr-only">
        {announce ? `${length} of ${maxLength} characters used` : ""}
      </span>
    </div>
  );
}
