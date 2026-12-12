"use client";

import { Field as FieldPrimitive } from "@base-ui/react/field";
import {
  type ChangeEvent,
  cloneElement,
  type FocusEvent,
  isValidElement,
  type ReactElement,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Icon } from "../icon";
import { Label } from "../label";
import {
  type FieldControlProps,
  type FieldProps,
  fieldStyles,
  hasValue,
  inRow,
  notSingleLine,
  resolveLabelPlacement,
  trackFloatStart,
} from "./styles";

function ErrorIcon() {
  return <Icon name="circle-x" />;
}

/** Label, control, help text and error, wired together: id, aria-describedby and aria-invalid. */
export function Field({
  label,
  description,
  error,
  required = false,
  labelPlacement,
  orientation,
  className,
  children,
  onBlur,
  onChange,
  ...props
}: FieldProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const floatRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const child = isValidElement(children) ? (children as ReactElement<FieldControlProps>) : null;
  const controlId = child?.props.id ?? `${id}control`;
  const descriptionId = `${id}description`;
  const errorId = `${id}error`;
  const disabled = Boolean(child?.props.disabled);
  const maxLength = child?.props.maxLength;
  const [typed, setTyped] = useState(() =>
    String(child?.props.value ?? child?.props.defaultValue ?? ""),
  );
  const length = child?.props.value !== undefined ? String(child.props.value).length : typed.length;

  // Once mounted, the label points at the control's id itself: a native control such as a
  // textarea isn't registered with the field, so the primitive's own link would lead nowhere.
  // Base UI controls take that same id a moment after mounting.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Errors wait until the person leaves the field or submits the form, never mid-typing.
  const [touched, setTouched] = useState(false);
  const showError = Boolean(error) && touched;
  useEffect(() => {
    const form = rootRef.current?.closest("form");
    if (!form) return;
    const markTouched = () => setTouched(true);
    form.addEventListener("submit", markTouched);
    form.addEventListener("invalid", markTouched, true);
    return () => {
      form.removeEventListener("submit", markTouched);
      form.removeEventListener("invalid", markTouched, true);
    };
  }, []);

  // A floating label sits inside a box for text, a select or tags; a checkbox, switch, radio group
  // or slider gets the label above it.
  const asked = resolveLabelPlacement(labelPlacement, orientation);
  const [fallback, setFallback] = useState(false);
  useEffect(() => {
    const box = floatRef.current;
    if (asked !== "floating" || !box?.querySelector(notSingleLine)) {
      setFallback(false);
      return;
    }
    setFallback(true);
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        "Field: a floating label needs a control with a box for text, such as an Input, Select or Textarea. The label sits above this checkbox, switch, radio group or slider instead.",
      );
    }
  }, [asked]);
  const placement = asked === "floating" && fallback ? "above" : asked;
  const floating = placement === "floating";
  // A list value, such as a TagsInput's tags, counts only when controlled: the typed text is the
  // text beside the tags, not the value, and the label reads the tags themselves.
  const listed = Array.isArray(child?.props.value ?? child?.props.defaultValue);
  const filled =
    hasValue(child?.props.value) || (!listed && child?.props.value === undefined && typed !== "");

  // The label starts after a leading adornment, such as an icon or a country button.
  useLayoutEffect(() => {
    const box = floatRef.current;
    if (!floating || !box) return;
    return trackFloatStart(box);
  }, [floating]);

  const describedBy =
    [
      child?.props["aria-describedby"],
      description ? descriptionId : null,
      showError ? errorId : null,
    ]
      .filter(Boolean)
      .join(" ") || undefined;
  const control = child
    ? cloneElement(child, {
        id: controlId,
        "aria-describedby": describedBy,
        "aria-invalid": showError ? true : child.props["aria-invalid"],
        "aria-required": required ? true : child.props["aria-required"],
        // A floating label rises once the input has a value, which :placeholder-shown tells.
        ...(floating ? { placeholder: child.props.placeholder ?? " " } : {}),
      })
    : children;
  const styles = fieldStyles({ labelPlacement: placement, invalid: showError });

  const fieldLabel = (
    <FieldPrimitive.Label
      {...(mounted ? { htmlFor: controlId } : {})}
      render={<Label required={required} disabled={disabled} className={styles.label()} />}
    >
      {label}
    </FieldPrimitive.Label>
  );

  return (
    <FieldPrimitive.Root
      ref={rootRef}
      data-slot="field"
      data-label-placement={placement}
      data-orientation={placement === "side" ? "horizontal" : "vertical"}
      invalid={showError}
      disabled={disabled}
      className={styles.root({ className })}
      onBlur={(event: FocusEvent<HTMLDivElement>) => {
        onBlur?.(event);
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setTouched(true);
      }}
      onChange={(event: ChangeEvent<HTMLDivElement>) => {
        onChange?.(event);
        const target = event.target as unknown as { value?: unknown };
        // Text typed beside tags or chips isn't the value: it turns into a tag and clears
        // without a change event, and the label reads the tags themselves.
        const beside = event.target instanceof Element && event.target.closest(inRow);
        if (typeof target.value === "string" && !beside) setTyped(target.value);
      }}
      {...props}
    >
      {floating ? null : fieldLabel}
      <div className={styles.control()}>
        {/* A floating label comes after its control in the box they share, so it paints above. */}
        <div
          ref={floatRef}
          data-slot="field-float"
          data-filled={floating && filled ? "" : undefined}
          className={styles.float()}
        >
          {control}
          {floating ? fieldLabel : null}
        </div>
        {description || maxLength !== undefined ? (
          <div className={styles.meta()}>
            {description ? (
              <FieldPrimitive.Description id={descriptionId} className={styles.description()}>
                {description}
              </FieldPrimitive.Description>
            ) : null}
            {maxLength !== undefined ? (
              <span data-slot="field-counter" className={styles.counter()}>
                {length}/{maxLength}
              </span>
            ) : null}
          </div>
        ) : null}
        {showError ? (
          <FieldPrimitive.Error id={errorId} match className={styles.error()}>
            <ErrorIcon />
            {error}
          </FieldPrimitive.Error>
        ) : null}
      </div>
    </FieldPrimitive.Root>
  );
}
