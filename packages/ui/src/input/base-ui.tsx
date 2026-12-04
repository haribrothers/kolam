"use client";

import { Input as InputPrimitive } from "@base-ui/react/input";
import {
  type ChangeEvent,
  type KeyboardEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { type InputProps, inputStyles } from "./styles";

function ClearIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

function EyeIcon({ off }: { off: boolean }) {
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
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      {off ? <path d="M4 4l16 16" /> : null}
    </svg>
  );
}

/** Sets the value as typing would, so React's onChange runs for controlled and uncontrolled inputs. */
function setInputValue(input: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

/** A single line of text, with optional start and end content, a Clear button and password reveal. */
export function Input({
  size,
  invalid,
  start,
  end,
  clearable = false,
  type = "text",
  className,
  ref,
  value,
  defaultValue,
  onChange,
  onKeyDown,
  ...props
}: InputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const endRef = useRef<HTMLSpanElement>(null);
  const [revealed, setRevealed] = useState(false);
  const [filledState, setFilled] = useState(() => String(value ?? defaultValue ?? "") !== "");
  const filled = value !== undefined ? String(value) !== "" : filledState;
  const password = type === "password";
  const showClear = clearable && filled && !props.disabled && !props.readOnly;
  const hasEnd = Boolean(end) || clearable || password;
  const styles = inputStyles({ size, hasStart: Boolean(start), hasEnd });

  // The text never runs under the end content, however wide it is.
  useLayoutEffect(() => {
    const input = inputRef.current;
    const endSlot = endRef.current;
    if (!input || !endSlot || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      input.style.paddingInlineEnd = `${endSlot.offsetWidth + 4}px`;
    });
    observer.observe(endSlot);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const input = inputRef.current;
    if (!input || input.labels?.length || input.title) return;
    if (input.getAttribute("aria-label") || input.getAttribute("aria-labelledby")) return;
    console.warn(
      "Input: placeholders are not labels. Give the input a Label (or wrap it in a Field) or an aria-label.",
    );
  }, []);

  const clear = () => {
    const input = inputRef.current;
    if (!input) return;
    setInputValue(input, "");
    input.focus();
  };

  return (
    <span data-slot="input" className={styles.root({ className })}>
      <InputPrimitive
        ref={(node: HTMLInputElement | null) => {
          inputRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
        }}
        type={password && revealed ? "text" : type}
        value={value}
        defaultValue={defaultValue}
        className={styles.input()}
        onChange={(event: ChangeEvent<HTMLInputElement>) => {
          setFilled(event.currentTarget.value !== "");
          onChange?.(event);
        }}
        onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
          onKeyDown?.(event);
          // Esc clears a search field; a second Esc reaches whatever is around it.
          if (event.defaultPrevented || event.key !== "Escape" || type !== "search") return;
          if (event.currentTarget.value === "") return;
          event.preventDefault();
          event.stopPropagation();
          clear();
        }}
        {...props}
        aria-invalid={invalid ? true : props["aria-invalid"]}
      />
      {start ? <span className={styles.start()}>{start}</span> : null}
      {hasEnd ? (
        <span ref={endRef} className={styles.end()}>
          {end}
          {showClear ? (
            <button type="button" aria-label="Clear" className={styles.button()} onClick={clear}>
              <ClearIcon />
            </button>
          ) : null}
          {password ? (
            <button
              type="button"
              aria-label={revealed ? "Hide password" : "Show password"}
              disabled={props.disabled}
              className={styles.button()}
              onClick={() => setRevealed((shown) => !shown)}
            >
              <EyeIcon off={revealed} />
            </button>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
