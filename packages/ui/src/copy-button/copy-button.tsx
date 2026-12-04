"use client";

import { useEffect, useRef, useState } from "react";
import { type CopyButtonProps, copyButtonStyles } from "./styles";

/** How long "Copied" shows before the button returns to idle: two seconds. */
const CONFIRM_FOR = 2000;
const FAILED_MESSAGE = "Couldn't copy. The text is selected so you can copy it.";

function CopyIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 9h11v11H9z" />
      <path d="M5 15H4V4h11v1" />
    </svg>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

/**
 * Selects the value where the person can see it: an input or textarea holding it, or the text
 * next to the button. Returns false when the value is nowhere nearby.
 */
function selectNearby(root: HTMLElement, value: string): boolean {
  let scope = root.parentElement;
  for (let depth = 0; scope && depth < 4; depth += 1, scope = scope.parentElement) {
    for (const field of scope.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
      "input, textarea",
    )) {
      if (!root.contains(field) && field.value === value) {
        field.focus();
        field.select();
        return true;
      }
    }
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const index = node.textContent?.indexOf(value) ?? -1;
      if (index < 0 || root.contains(node)) continue;
      const range = document.createRange();
      range.setStart(node, index);
      range.setEnd(node, index + value.length);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      return true;
    }
  }
  return false;
}

/** Copies a value and confirms it for two seconds. If copying fails, it selects the text instead. */
export function CopyButton({
  value,
  label,
  onCopy,
  size,
  variant,
  className,
  onClick,
  type,
  ...props
}: CopyButtonProps) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const fallbackRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [showFallback, setShowFallback] = useState(false);
  const styles = copyButtonStyles({ size, variant, withLabel: Boolean(label) });

  useEffect(() => () => clearTimeout(timer.current), []);

  // The failure message stays until the person clicks elsewhere or presses Esc.
  useEffect(() => {
    if (status !== "failed") return;
    const dismiss = (event: Event) => {
      if (event instanceof KeyboardEvent && event.key !== "Escape") return;
      if (event.type === "pointerdown" && rootRef.current?.contains(event.target as Node)) return;
      setStatus("idle");
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", dismiss);
    };
  }, [status]);

  useEffect(() => {
    if (status === "failed" && showFallback) fallbackRef.current?.select();
  }, [status, showFallback]);

  const copy = async () => {
    clearTimeout(timer.current);
    try {
      // Insecure (http) pages have no clipboard API; that takes the fallback path below.
      if (!navigator.clipboard?.writeText) throw new Error("No clipboard");
      await navigator.clipboard.writeText(value);
      setStatus("copied");
      onCopy?.(value);
      timer.current = setTimeout(() => setStatus("idle"), CONFIRM_FOR);
    } catch {
      const root = rootRef.current;
      setShowFallback(!(root && selectNearby(root, value)));
      setStatus("failed");
    }
  };

  // States demos force the confirmation with data-state-copied, like the other data-state-* hooks.
  const copied = status === "copied" || "data-state-copied" in props;
  return (
    <span ref={rootRef} data-slot="copy-button" className={styles.root({ className })}>
      <button
        type={type ?? "button"}
        data-copied={copied ? "" : undefined}
        className={styles.button()}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) void copy();
        }}
        {...props}
      >
        {label ? (
          <>
            {copied ? <CheckIcon className={styles.check()} /> : <CopyIcon />}
            {copied ? "Copied" : label}
          </>
        ) : (
          <>
            <CopyIcon />
            {copied ? (
              <span className={styles.pill()}>
                <CheckIcon className={styles.check()} />
                Copied
              </span>
            ) : (
              <span className="sr-only">Copy</span>
            )}
          </>
        )}
      </button>
      {/* Announces "Copied" once, politely; shows the failure message where it can be read. */}
      <span role="status" className={status === "failed" ? styles.message() : "sr-only"}>
        {copied ? "Copied" : null}
        {status === "failed" ? FAILED_MESSAGE : null}
        {status === "failed" && showFallback ? (
          <input
            ref={fallbackRef}
            readOnly
            value={value}
            aria-label="Text to copy"
            className={styles.fallback()}
          />
        ) : null}
      </span>
    </span>
  );
}
