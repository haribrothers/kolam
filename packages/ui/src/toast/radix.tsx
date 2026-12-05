"use client";

import { Toast as RadixToast } from "radix-ui";
import { type ReactNode, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  dismissToast,
  purgeClosedToasts,
  removeToast,
  stackLayout,
  stackStyle,
  type ToasterProps,
  type ToastProps,
  type ToastRecord,
  type ToastVariant,
  toastKeyframes,
  toastStyles,
  useToastHeights,
  useToastRecords,
  useToastRegion,
  useToastTimers,
  VISIBLE_TOASTS,
} from "./styles";

/**
 * The region toasts appear in. Mount it once near the root, then call `toast()` from anywhere.
 * F6 or Alt + T moves focus into it; hovering or focusing it pauses the timers.
 */
export function Toaster({ position = "bottom-right", className, container }: ToasterProps) {
  const list = useToastRecords();
  const open = list.some((record) => record.open);
  const { ref: region, paused, expanded } = useToastRegion(open);
  const { heights, measure } = useToastHeights();
  useToastTimers(list, paused);
  useEffect(() => purgeClosedToasts(), []);
  const styles = toastStyles({ position });
  const layout = stackLayout(list, heights);

  const viewport = (
    <RadixToast.Viewport
      ref={region}
      // The shared hook handles F6 and Alt + T, as on Base UI.
      hotkey={[]}
      label="Notifications"
      data-slot="toaster"
      data-inline={container ? "" : undefined}
      data-expanded={expanded ? "" : undefined}
      className={styles.viewport({ className })}
    />
  );
  return (
    <RadixToast.Provider
      // The shared timers close toasts, so they behave the same on every primitive.
      duration={Number.POSITIVE_INFINITY}
      swipeDirection={position === "bottom-center" ? "down" : "right"}
      label="Notification"
    >
      <style href="kolam-toast" precedence="kolam">
        {toastKeyframes}
      </style>
      {[...list].reverse().map((record) => (
        <Item
          key={record.id}
          record={record}
          place={layout.get(record.id)}
          expanded={expanded}
          position={position}
          measure={measure(record.id)}
        />
      ))}
      {container ? createPortal(viewport, container) : viewport}
    </RadixToast.Provider>
  );
}

function Item({
  record,
  place,
  expanded,
  position,
  measure,
}: {
  record: ToastRecord;
  place: { index: number; offset: number } | undefined;
  expanded: boolean;
  position: NonNullable<ToasterProps["position"]>;
  measure: (element: HTMLElement | null) => void;
}) {
  const ref = useRef<HTMLLIElement>(null);
  const styles = toastStyles({ position });
  const index = place?.index ?? 0;
  const limited = record.open && index >= VISIBLE_TOASTS;

  // A closed toast leaves the store once its fade has played (at once with reduced motion).
  useEffect(() => {
    if (record.open) return;
    let cancelled = false;
    const animations = ref.current?.getAnimations?.() ?? [];
    const done = () => {
      if (!cancelled) removeToast(record.id);
    };
    Promise.all(animations.map((animation) => animation.finished)).then(done, done);
    return () => {
      cancelled = true;
    };
  }, [record.open, record.id]);

  return (
    <RadixToast.Root
      ref={ref}
      open={record.open}
      onOpenChange={(open) => {
        if (!open) dismissToast(record.id);
      }}
      duration={Number.POSITIVE_INFINITY}
      type={record.variant === "error" ? "foreground" : "background"}
      data-slot="toast"
      data-variant={record.variant}
      data-closing={record.open ? undefined : ""}
      data-limited={limited ? "" : undefined}
      inert={limited || undefined}
      className={styles.root()}
      style={stackStyle(place, expanded, position === "top-right")}
    >
      <ToastBody
        record={record}
        behind={index > 0 && !expanded}
        measure={measure}
        title={
          <RadixToast.Title data-slot="toast-title" className={styles.title()}>
            {record.title}
          </RadixToast.Title>
        }
        description={
          record.description ? (
            <RadixToast.Description className={styles.description()}>
              {record.description}
            </RadixToast.Description>
          ) : null
        }
        action={
          record.action ? (
            <RadixToast.Action
              altText={record.action.label}
              className={styles.action()}
              onClick={() => record.action?.onClick()}
            >
              {record.action.label}
            </RadixToast.Action>
          ) : null
        }
        close={
          <RadixToast.Close aria-label="Close" className={styles.close()}>
            <CloseIcon />
          </RadixToast.Close>
        }
      />
    </RadixToast.Root>
  );
}

/** One toast drawn in place, outside the region: for docs, previews and states. */
export function Toast({ title, description, variant = "default", action, className }: ToastProps) {
  const styles = toastStyles({ variant });
  return (
    <div data-slot="toast" data-variant={variant} className={styles.static({ className })}>
      <style href="kolam-toast" precedence="kolam">
        {toastKeyframes}
      </style>
      <ToastBody
        record={{ variant }}
        title={
          <div data-slot="toast-title" className={styles.title()}>
            {title}
          </div>
        }
        description={description ? <div className={styles.description()}>{description}</div> : null}
        action={
          action ? (
            <button type="button" className={styles.action()} onClick={action.onClick}>
              {action.label}
            </button>
          ) : null
        }
        close={
          <span aria-hidden="true" className={styles.close()}>
            <CloseIcon />
          </span>
        }
      />
    </div>
  );
}

/** The inside of a toast: icon, title, description, action and close. */
function ToastBody({
  record,
  behind = false,
  measure,
  title,
  description,
  action,
  close,
}: {
  record: { variant: ToastVariant };
  behind?: boolean;
  measure?: (element: HTMLElement | null) => void;
  title: ReactNode;
  description: ReactNode;
  action: ReactNode;
  close: ReactNode;
}) {
  const styles = toastStyles({ variant: record.variant });
  return (
    <div ref={measure} data-behind={behind ? "" : undefined} className={styles.content()}>
      <span data-slot="toast-icon" className={styles.icon()}>
        <VariantIcon variant={record.variant} spin={styles.spin()} />
      </span>
      <div className={styles.text()}>
        {title}
        {description}
      </div>
      {action}
      {close}
    </div>
  );
}

function VariantIcon({ variant, spin }: { variant: ToastVariant; spin: string }) {
  const props = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  } as const;
  switch (variant) {
    case "success":
      return (
        <svg {...props} aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M8 12.5l2.5 2.5L16 9.5" />
        </svg>
      );
    case "error":
      return (
        <svg {...props} aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M15 9l-6 6M9 9l6 6" />
        </svg>
      );
    case "warning":
      return (
        <svg {...props} aria-hidden="true">
          <path d="M10.3 4.2L2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z" />
          <path d="M12 10v4M12 17h.01" />
        </svg>
      );
    case "info":
      return (
        <svg {...props} aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 8h.01" />
        </svg>
      );
    case "loading":
      return (
        <svg {...props} aria-hidden="true" data-motion-essential="" className={spin}>
          <circle cx="12" cy="12" r="9" strokeOpacity="0.25" />
          <path d="M21 12a9 9 0 0 0-9-9" />
        </svg>
      );
    default:
      return null;
  }
}

function CloseIcon() {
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
