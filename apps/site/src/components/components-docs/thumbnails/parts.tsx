import type { ReactNode } from "react";

/**
 * Small drawing parts for the component index thumbnails. Every thumbnail is plain markup in the
 * theme's tokens; its one action plays under `thumb-on:` (the card hovered or focused) and, with
 * reduced motion, jumps straight to where it ends.
 */

/** Motion for a part that changes when the card is hovered or focused. */
export const anim =
  "transition-all duration-(--duration-slow) ease-standard motion-reduce:transition-none";
/** The same, a beat later, for a second part that follows the first. */
export const later = `${anim} delay-(--duration-fast)`;

const join = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");

/** A placeholder line: quiet filler around the part the card is about. */
export function Bar({ w, strong, className }: { w: string; strong?: boolean; className?: string }) {
  return (
    <span
      className={join(
        "block shrink-0 rounded-full",
        strong ? "h-2 bg-foreground" : "h-1.5 bg-border",
        w,
        className,
      )}
    />
  );
}

/** A page or app window behind the component, cropped by the thumbnail. */
export function Panel({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <div className={join("absolute rounded-overlay border border-border bg-surface", className)}>
      {children}
    </div>
  );
}

/** A popup surface: menus, popovers, dialogs, toasts. */
export function Float({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <div
      className={join(
        "absolute rounded-overlay border border-border bg-popover shadow-overlay",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Btn({
  variant = "primary",
  className,
  children,
}: {
  variant?: "primary" | "outline" | "ghost" | "danger";
  className?: string;
  children?: ReactNode;
}) {
  return (
    <span
      className={join(
        "inline-flex h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-control px-3 font-medium text-xs",
        variant === "primary" && "bg-primary text-primary-foreground",
        variant === "outline" && "border border-input bg-surface text-foreground",
        variant === "ghost" && "text-foreground",
        variant === "danger" && "bg-danger text-danger-foreground",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** A text field with an optional leading icon and trailing part. */
export function Field({
  className,
  icon,
  end,
  children,
}: {
  className?: string;
  icon?: ReactNode;
  end?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <span
      className={join(
        "flex h-8 items-center gap-2 rounded-control border border-input bg-surface px-2.5 text-foreground text-xs",
        className,
      )}
    >
      {icon ? <span className="text-muted-foreground [&_svg]:size-3.5">{icon}</span> : null}
      <span className="relative min-w-0 flex-1 truncate">{children}</span>
      {end}
    </span>
  );
}

export function Label({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={join("block font-medium text-foreground text-xs", className)}>{children}</span>
  );
}

/** Two texts in one place: the first shows at rest, the second once the card is hovered. */
export function Swap({ a, b, className }: { a: ReactNode; b: ReactNode; className?: string }) {
  return (
    <span className={join("relative inline-grid", className)}>
      <span
        className={`${anim} col-start-1 row-start-1 thumb-on:-translate-y-1 thumb-on:opacity-0`}
      >
        {a}
      </span>
      <span
        className={`${later} col-start-1 row-start-1 translate-y-1 opacity-0 thumb-on:translate-y-0 thumb-on:opacity-100`}
      >
        {b}
      </span>
    </span>
  );
}

/** A switch: off at rest; `turns` switches it on when the card is hovered. */
export function Toggle({ on, turns }: { on?: boolean; turns?: boolean }) {
  return (
    <span
      className={join(
        anim,
        "flex h-4.5 w-8 shrink-0 items-center rounded-full p-0.5",
        on ? "bg-foreground" : "bg-switch-off",
        turns && "thumb-on:bg-foreground",
      )}
    >
      <span
        className={join(
          anim,
          "size-3.5 rounded-full bg-surface shadow-segment",
          on && "translate-x-3.5 rtl:-translate-x-3.5",
          turns && "thumb-on:translate-x-3.5 rtl:thumb-on:-translate-x-3.5",
        )}
      />
    </span>
  );
}

/** A checkbox; `ticks` checks it when the card is hovered. */
export function Box({ checked, ticks }: { checked?: boolean; ticks?: boolean }) {
  return (
    <span
      className={join(
        anim,
        "flex size-3.5 shrink-0 items-center justify-center rounded-xs border",
        checked ? "border-foreground bg-foreground" : "border-input bg-surface",
        ticks && "thumb-on:border-foreground thumb-on:bg-foreground",
      )}
    >
      <CheckIcon
        className={join(
          anim,
          "size-2.5 text-primary-foreground",
          !checked && "opacity-0",
          ticks && "thumb-on:opacity-100",
        )}
      />
    </span>
  );
}

/** A radio button; `picks` selects it when the card is hovered and `drops` clears it. */
export function Dot({ on, picks, drops }: { on?: boolean; picks?: boolean; drops?: boolean }) {
  return (
    <span
      className={join(
        anim,
        "size-3.5 shrink-0 rounded-full border bg-surface",
        on ? "border-[0.25rem] border-foreground" : "border-input",
        picks && "thumb-on:border-[0.25rem] thumb-on:border-foreground",
        drops && "thumb-on:border thumb-on:border-input",
      )}
    />
  );
}

/** A small round avatar with initials. */
export function Face({
  initials,
  tone,
  className,
}: {
  initials: string;
  tone: string;
  className?: string;
}) {
  return (
    <span
      className={join(
        "flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-surface font-semibold text-[0.625rem]",
        tone,
        className,
      )}
    >
      {initials}
    </span>
  );
}

/** The pointer, drawn over the part it presses. */
export function Pointer({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 22"
      aria-hidden="true"
      className={join("absolute h-5 w-4.5 text-foreground", className)}
    >
      <path
        d="M2 1.5v16l4.3-4.1 2.8 6.4 2.9-1.3-2.8-6.3H15z"
        fill="currentColor"
        className="stroke-surface"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Svg({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={join("size-3.5 shrink-0", className)}
    >
      {children}
    </svg>
  );
}

export const CheckIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Svg>
);
export const ChevronDown = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="m6 9 6 6 6-6" />
  </Svg>
);
export const ChevronRight = ({ className }: { className?: string }) => (
  <Svg className={join("rtl:rotate-180", className)}>
    <path d="m9 6 6 6-6 6" />
  </Svg>
);
export const SearchIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </Svg>
);
export const CalendarIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 10h18M8 3v4M16 3v4" />
  </Svg>
);
export const ClockIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Svg>
);
export const CopyIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M9 9h11v11H9z" />
    <path d="M5 15H4V4h11v1" />
  </Svg>
);
export const CloseIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Svg>
);
export const UploadIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />
  </Svg>
);
export const FolderIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
  </Svg>
);
export const FileIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M14 3H6v18h12V7z" />
    <path d="M14 3v4h4" />
  </Svg>
);
export const GripIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={join("size-3.5 shrink-0", className)}>
    {[6, 12, 18].map((y) =>
      [9, 15].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" fill="currentColor" />),
    )}
  </svg>
);
export const AlertIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v5M12 16.5v.01" />
  </Svg>
);
export const MoreIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={join("size-3.5 shrink-0", className)}>
    {[6, 12, 18].map((x) => (
      <circle key={x} cx={x} cy="12" r="1.6" fill="currentColor" />
    ))}
  </svg>
);
export const MinusIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M6 12h12" />
  </Svg>
);
export const PlusIcon = ({ className }: { className?: string }) => (
  <Svg className={className}>
    <path d="M12 6v12M6 12h12" />
  </Svg>
);
