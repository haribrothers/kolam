"use client";

import { type ReactNode, useId, useLayoutEffect, useRef, useState } from "react";
import { shareRef } from "../../system/share-ref";
import { addonStyles, type InputGroupProps, inputGroupStyles } from "./styles";

type AddonKind = "none" | "text" | "element";

function kindOf(addon: ReactNode): AddonKind {
  if (addon === undefined || addon === null || addon === false) return "none";
  return typeof addon === "string" || typeof addon === "number" ? "text" : "element";
}

/**
 * An input with text, icons or buttons attached to its sides. Addons stay out of the accessible
 * name unless `startInName` or `endInName` says they change the meaning (like a currency).
 */
export function InputGroup({
  start,
  end,
  size,
  startInName = false,
  endInName = false,
  invalid,
  className,
  id,
  type = "text",
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-invalid": ariaInvalid,
  ref: outerRef,
  ...props
}: InputGroupProps) {
  const autoId = useId();
  const inputId = id ?? `${autoId}-input`;
  const startId = `${autoId}-start`;
  const endId = `${autoId}-end`;
  const ownLabelId = `${autoId}-label`;
  const ref = useRef<HTMLInputElement>(null);
  const startKind = kindOf(start);
  const endKind = kindOf(end);
  const named = (startInName && startKind !== "none") || (endInName && endKind !== "none");

  // The name is the input's own label followed by the meaningful addons. A native <label> is
  // found after mount, so its text can lead the name.
  const [nativeLabelIds, setNativeLabelIds] = useState<string[]>([]);
  useLayoutEffect(() => {
    const input = ref.current;
    if (!named || !input || labelledBy || ariaLabel) return;
    const ids = [...(input.labels ?? [])].map((label, index) => {
      if (!label.id) label.id = `${inputId}-label-${index}`;
      return label.id;
    });
    setNativeLabelIds((current) => (current.join(" ") === ids.join(" ") ? current : ids));
  }, [named, labelledBy, ariaLabel, inputId]);

  const nameIds = named
    ? [
        ...(labelledBy ? [labelledBy] : ariaLabel ? [ownLabelId] : nativeLabelIds),
        ...(startInName && startKind !== "none" ? [startId] : []),
        ...(endInName && endKind !== "none" ? [endId] : []),
      ].join(" ")
    : labelledBy;

  const styles = inputGroupStyles({ size, start: startKind, end: endKind });
  return (
    <div data-slot="input-group" className={styles.root({ className })}>
      {named && ariaLabel ? (
        <span id={ownLabelId} hidden>
          {ariaLabel}
        </span>
      ) : null}
      {startKind !== "none" ? (
        <span
          id={startId}
          data-slot="input-group-addon"
          className={addonStyles({ kind: startKind, side: "start" })}
        >
          {start}
        </span>
      ) : null}
      <input
        {...props}
        ref={shareRef(ref, outerRef)}
        id={inputId}
        type={type}
        aria-label={ariaLabel}
        aria-labelledby={nameIds || undefined}
        aria-invalid={invalid || ariaInvalid || undefined}
        data-slot="input-group-input"
        className={styles.input()}
      />
      {endKind !== "none" ? (
        <span
          id={endId}
          data-slot="input-group-addon"
          className={addonStyles({ kind: endKind, side: "end" })}
        >
          {end}
        </span>
      ) : null}
    </div>
  );
}
