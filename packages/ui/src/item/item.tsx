"use client";

import {
  Children,
  type ComponentProps,
  cloneElement,
  createContext,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useContext,
} from "react";
import { type ItemProps, itemStyles } from "./styles";

type AnyProps = Record<string, unknown>;

const InGroup = createContext(false);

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

/** A list of items. Screen readers announce it as a list and count its rows. */
export function ItemGroup({ className, children, ...props }: ComponentProps<"div">) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: items are often links or buttons laid out in a div; role="list" keeps the list semantics
    <div
      role="list"
      data-slot="item-group"
      {...props}
      className={itemStyles().group({ className })}
    >
      <InGroup value={true}>{children}</InGroup>
    </div>
  );
}

/**
 * A row with media, a title, a description and actions. Given `render` (or `asChild`) it becomes
 * a link or button: the whole row is one Tab stop and the actions stay separate stops beside it.
 */
export function Item({
  variant,
  size,
  selected = false,
  render,
  asChild = false,
  className,
  children,
  ...props
}: ItemProps) {
  const inGroup = useContext(InGroup);
  const styles = itemStyles({ variant, size });

  // Actions sit outside the link or button: interactive content can't nest inside another.
  let main: ReactElement<AnyProps> | undefined;
  let inner: ReactNode = children;
  if (asChild && isValidElement(children)) {
    main = children as ReactElement<AnyProps>;
    inner = main.props.children as ReactNode;
  } else if (render && isValidElement(render)) {
    main = render as ReactElement<AnyProps>;
  }
  const actions: ReactNode[] = [];
  const content: ReactNode[] = [];
  Children.forEach(inner, (child) => {
    if (isValidElement(child) && child.type === ItemActions) actions.push(child);
    else content.push(child);
  });
  const check = selected ? (
    <>
      <span className="sr-only">, selected</span>
      <CheckIcon className={styles.check()} />
    </>
  ) : null;

  const body = main ? (
    cloneElement(
      main,
      {
        "data-slot": "item-main",
        className: styles.main({ className: main.props.className as string | undefined }),
      },
      <>
        {content}
        {check}
      </>,
    )
  ) : (
    <div data-slot="item-content" className={styles.content()}>
      {content}
      {check}
    </div>
  );

  return (
    <div
      role={inGroup ? "listitem" : undefined}
      data-slot="item"
      data-selected={selected || undefined}
      {...props}
      className={styles.root({ className })}
    >
      {body}
      {actions}
    </div>
  );
}

/** An avatar, icon or image at the start of the row. */
export function ItemMedia({ className, ...props }: ComponentProps<"span">) {
  return <span data-slot="item-media" {...props} className={itemStyles().media({ className })} />;
}

/** Holds the title and description. */
export function ItemContent({ className, ...props }: ComponentProps<"span">) {
  return <span data-slot="item-text" {...props} className={itemStyles().text({ className })} />;
}

/** The row's main line. */
export function ItemTitle({ className, ...props }: ComponentProps<"span">) {
  return <span data-slot="item-title" {...props} className={itemStyles().title({ className })} />;
}

/** A quieter second line. */
export function ItemDescription({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      data-slot="item-description"
      {...props}
      className={itemStyles().description({ className })}
    />
  );
}

/** Buttons, menus or badges at the end of the row. Each control is its own Tab stop. */
export function ItemActions({ className, ...props }: ComponentProps<"div">) {
  return (
    <div data-slot="item-actions" {...props} className={itemStyles().actions({ className })} />
  );
}
