"use client";

import {
  cloneElement,
  isValidElement,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { type ButtonProps, buttonStyles } from "./styles";

type AnyProps = Record<string, unknown>;

/** Joins our props with an element's own: classes concatenate, handlers both run. */
function mergeProps(ours: AnyProps, theirs: AnyProps): AnyProps {
  const merged: AnyProps = { ...ours, ...theirs };
  for (const key of Object.keys(ours)) {
    const a = ours[key];
    const b = theirs[key];
    if (key === "className") merged.className = [a, b].filter(Boolean).join(" ");
    else if (key === "style") merged.style = { ...(a as object), ...(b as object) };
    else if (/^on[A-Z]/.test(key) && typeof a === "function" && typeof b === "function") {
      merged[key] = (...args: unknown[]) => {
        (b as (...x: unknown[]) => void)(...args);
        (a as (...x: unknown[]) => void)(...args);
      };
    }
  }
  return merged;
}

function Spinner() {
  return (
    <svg
      data-slot="spinner"
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className="motion-safe:animate-spin"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Starts an action. Six variants, three sizes and a square icon size. */
export function Button({
  variant,
  size,
  loading = false,
  startIcon,
  endIcon,
  render,
  asChild = false,
  className,
  children,
  onClick,
  type,
  style,
  ref: forwardedRef,
  ...props
}: ButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  // The button measures itself and also hands its element to a parent, such as a menu trigger.
  const setRef = useCallback(
    (node: HTMLButtonElement | null) => {
      ref.current = node;
      if (typeof forwardedRef === "function") return forwardedRef(node);
      if (forwardedRef) forwardedRef.current = node;
    },
    [forwardedRef],
  );
  const [minWidth, setMinWidth] = useState<number | undefined>(undefined);

  // Loading never makes the button narrower than it was.
  useLayoutEffect(() => {
    if (loading && ref.current) setMinWidth(ref.current.offsetWidth);
    if (!loading) setMinWidth(undefined);
  }, [loading]);

  if (process.env.NODE_ENV !== "production" && size === "icon") {
    if (!props["aria-label"] && !props["aria-labelledby"]) {
      console.warn("Button: an icon-only button needs an aria-label.");
    }
  }

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (loading) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  const content = (
    <>
      {loading ? <Spinner /> : startIcon}
      {children}
      {endIcon}
    </>
  );
  const ours: AnyProps = {
    ...props,
    ref: setRef,
    className: buttonStyles({ variant, size, className }),
    style: minWidth === undefined ? style : { ...style, minWidth },
    onClick: handleClick,
    "aria-busy": loading || undefined,
    "data-slot": "button",
  };

  if (asChild && isValidElement(children)) {
    const child = children as ReactElement<AnyProps>;
    return cloneElement(
      child,
      mergeProps(ours, child.props),
      <>
        {loading ? <Spinner /> : startIcon}
        {child.props.children as ReactNode}
        {endIcon}
      </>,
    );
  }
  if (render && isValidElement(render)) {
    const element = render as ReactElement<AnyProps>;
    return cloneElement(element, mergeProps(ours, element.props), content);
  }
  return (
    <button {...(ours as ButtonProps)} type={type ?? "button"}>
      {content}
    </button>
  );
}
