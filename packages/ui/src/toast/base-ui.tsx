"use client";

import { Toast as BaseToast } from "@base-ui/react/toast";
import { type ReactNode, useEffect, useRef } from "react";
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
  useToastTimers(list, paused);
  useEffect(() => purgeClosedToasts(), []);
  const styles = toastStyles({ position });

  return (
    <BaseToast.Provider limit={VISIBLE_TOASTS} timeout={0}>
      <style href="kolam-toast" precedence="kolam">
        {toastKeyframes}
      </style>
      <Sync list={list} />
      <BaseToast.Portal container={container ?? undefined}>
        <BaseToast.Viewport
          ref={region}
          data-slot="toaster"
          data-inline={container ? "" : undefined}
          data-expanded={expanded ? "" : undefined}
          className={styles.viewport({ className })}
        >
          <Toasts list={list} position={position} expanded={expanded} />
        </BaseToast.Viewport>
      </BaseToast.Portal>
    </BaseToast.Provider>
  );
}

/** Mirrors the toast store into Base UI's toast list: adds, updates and closes. */
function Sync({ list }: { list: ToastRecord[] }) {
  const manager = BaseToast.useToastManager();
  const synced = useRef(new Map<string, { key: number; open: boolean }>());
  useEffect(() => {
    const seen = synced.current;
    for (const record of list) {
      const last = seen.get(record.id);
      const fields = {
        title: record.title,
        description: record.description,
        type: record.variant,
        priority: record.variant === "error" ? ("high" as const) : ("low" as const),
        // The shared timers close toasts, so they behave the same on every primitive.
        timeout: 0,
      };
      if (!last) {
        if (!record.open) continue;
        const id = record.id;
        manager.add({
          id,
          ...fields,
          onClose: () => dismissToast(id),
          onRemove: () => removeToast(id),
        });
      } else if (record.open && last.key !== record.updateKey) {
        manager.update(record.id, fields);
      } else if (!record.open && last.open) {
        manager.close(record.id);
      }
      seen.set(record.id, { key: record.updateKey, open: record.open });
    }
    for (const id of seen.keys()) {
      if (!list.some((record) => record.id === id)) seen.delete(id);
    }
  }, [list, manager]);
  return null;
}

function Toasts({
  list,
  position,
  expanded,
}: {
  list: ToastRecord[];
  position: NonNullable<ToasterProps["position"]>;
  expanded: boolean;
}) {
  const { toasts } = BaseToast.useToastManager();
  const { heights, measure } = useToastHeights();
  const layout = stackLayout(list, heights);
  const styles = toastStyles({ position });
  return toasts.map((item) => {
    const record = list.find((r) => r.id === item.id);
    if (!record) return null;
    const place = layout.get(record.id);
    const index = place?.index ?? 0;
    return (
      <BaseToast.Root
        key={record.id}
        toast={item}
        data-slot="toast"
        data-variant={record.variant}
        data-closing={record.open ? undefined : ""}
        className={styles.root()}
        style={stackStyle(place, expanded, position === "top-right")}
      >
        <ToastBody
          record={record}
          behind={index > 0 && !expanded}
          measure={measure(record.id)}
          title={
            <BaseToast.Title data-slot="toast-title" className={styles.title()}>
              {record.title}
            </BaseToast.Title>
          }
          description={
            record.description ? (
              <BaseToast.Description className={styles.description()}>
                {record.description}
              </BaseToast.Description>
            ) : null
          }
          action={
            record.action ? (
              <BaseToast.Action
                className={styles.action()}
                onClick={() => {
                  record.action?.onClick();
                  dismissToast(record.id);
                }}
              >
                {record.action.label}
              </BaseToast.Action>
            ) : null
          }
          close={
            <BaseToast.Close aria-label="Close" className={styles.close()}>
              <CloseIcon />
            </BaseToast.Close>
          }
        />
      </BaseToast.Root>
    );
  });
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
