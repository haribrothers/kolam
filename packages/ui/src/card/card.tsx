"use client";

import {
  cloneElement,
  createContext,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useContext,
  useId,
} from "react";
import { type CardPartProps, type CardProps, cardStyles } from "./styles";

type AnyProps = Record<string, unknown>;

const styles = cardStyles();

/** The id the title takes, so a linked card's link is named by it. */
const CardContext = createContext<string | undefined>(undefined);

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

/** Renders `fallback`, or the `render` element with our props merged in. */
function renderPart(
  fallback: ReactElement<AnyProps>,
  render: ReactElement | undefined,
  props: AnyProps,
  children: ReactNode,
) {
  if (render && isValidElement(render)) {
    const element = render as ReactElement<AnyProps>;
    return cloneElement(element, mergeProps(props, element.props), children);
  }
  return cloneElement(fallback, props, children);
}

/**
 * Groups related content and actions in a bordered box. With `href` the whole card is one link,
 * named by its title; buttons inside stay separate Tab stops.
 */
export function Card({
  variant,
  selected = false,
  padding,
  href,
  render,
  asChild = false,
  className,
  children,
  ...props
}: CardProps) {
  const titleId = useId();
  const linked = href !== undefined;
  const ours: AnyProps = {
    ...props,
    className: styles.root({
      variant: linked ? "interactive" : variant,
      selected,
      padding: padding ?? "default",
      linked,
      focusable: !linked && variant === "interactive" && props.tabIndex !== undefined,
      className,
    }),
    "data-slot": "card",
    "data-selected": selected ? "" : undefined,
  };
  const link = linked ? (
    // biome-ignore lint/a11y/useAnchorContent: the link covers the card and takes its name from the title
    <a data-slot="card-link" href={href} aria-labelledby={titleId} className={styles.link()} />
  ) : null;

  let card: ReactElement;
  if (asChild && isValidElement(children)) {
    const child = children as ReactElement<AnyProps>;
    card = cloneElement(
      child,
      mergeProps(ours, child.props),
      <>
        {link}
        {child.props.children as ReactNode}
      </>,
    );
  } else {
    card = renderPart(
      <div />,
      render,
      ours,
      <>
        {link}
        {children}
      </>,
    );
  }
  return <CardContext value={titleId}>{card}</CardContext>;
}

/** The title row: title, description and an action at the end. */
export function CardHeader({ className, render, children, ...props }: CardPartProps) {
  return renderPart(
    <div />,
    render,
    { ...props, "data-slot": "card-header", className: styles.header({ className }) },
    children,
  );
}

/** The card's name. A linked card's link reads it. */
export function CardTitle({ className, render, children, id, ...props }: CardPartProps) {
  const titleId = useContext(CardContext);
  return renderPart(
    <div />,
    render,
    {
      ...props,
      id: id ?? titleId,
      "data-slot": "card-title",
      className: styles.title({ className }),
    },
    children,
  );
}

/** A quieter line under the title. */
export function CardDescription({ className, render, children, ...props }: CardPartProps) {
  return renderPart(
    <p />,
    render,
    { ...props, "data-slot": "card-description", className: styles.description({ className }) },
    children,
  );
}

/** A badge or button at the end of the header. */
export function CardAction({ className, render, children, ...props }: CardPartProps) {
  return renderPart(
    <div />,
    render,
    { ...props, "data-slot": "card-action", className: styles.action({ className }) },
    children,
  );
}

/** The body of the card. */
export function CardContent({ className, render, children, ...props }: CardPartProps) {
  return renderPart(
    <div />,
    render,
    { ...props, "data-slot": "card-content", className: styles.content({ className }) },
    children,
  );
}

/** Buttons and links at the bottom of the card. */
export function CardFooter({ className, render, children, ...props }: CardPartProps) {
  return renderPart(
    <div />,
    render,
    { ...props, "data-slot": "card-footer", className: styles.footer({ className }) },
    children,
  );
}

/** An image or video that runs to the card's edges when it comes first. */
export function CardMedia({ className, render, children, ...props }: CardPartProps) {
  return renderPart(
    <div />,
    render,
    { ...props, "data-slot": "card-media", className: styles.media({ className }) },
    children,
  );
}
