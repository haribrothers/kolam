import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { tv } from "tailwind-variants";
import { focusRing, touchTarget } from "../../system/control";

export const sidebarStyles = tv({
  slots: {
    wrapper: "flex w-full has-data-[variant=inset]:bg-inset-ground inset:bg-inset-ground",
    // The sidebar leaves the layout under 640 px; the trigger opens it as a sheet there instead.
    root: "group/sidebar peer relative hidden shrink-0 text-foreground sm:flex",
    panel: [
      "flex h-full w-sidebar-width flex-col overflow-hidden bg-sidebar",
      "transition-[width] duration-(--duration-base) ease-standard motion-reduce:transition-none",
      "group-data-[collapsible=icon]/sidebar:w-sidebar-collapsed",
      "group-data-[collapsible=offcanvas]/sidebar:invisible group-data-[collapsible=offcanvas]/sidebar:w-0 group-data-[collapsible=offcanvas]/sidebar:border-0",
    ],
    sheetPanel: "flex h-full w-full flex-col overflow-hidden",
    header: "flex shrink-0 flex-col gap-2 p-2",
    content: "flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overflow-x-hidden p-2",
    footer: "mt-auto flex shrink-0 flex-col gap-2 p-2",
    group: "flex min-w-0 flex-col gap-0.5",
    groupLabel: [
      "flex h-7 shrink-0 items-center px-2 font-medium text-muted-foreground text-xs",
      "group-data-[collapsible=icon]/sidebar:hidden",
    ],
    // A collapsible group's heading keeps the 28 px label look; its chevron is the small icon.
    groupTrigger: [
      "min-h-7! w-full shrink-0 text-muted-foreground! text-xs! hover:text-foreground! [&>span:last-child]:size-icon-sm",
      "group-data-[collapsible=icon]/sidebar:hidden!",
    ],
    // The open panel clips its content as it animates; a 4 px margin keeps the items' focus rings
    // inside it.
    collapsible: [
      "[&_[data-slot=collapsible-content]]:-m-1 [&_[data-slot=collapsible-content]]:p-1",
      "[&_[data-slot=collapsible-motion]>*]:-m-1 [&_[data-slot=collapsible-motion]>*]:p-1",
    ],
    // The group's items sit 2 px under its heading, as in a group that does not collapse.
    groupContent: "pt-0.5!",
    list: "flex min-w-0 flex-col gap-0.5",
    item: [
      "relative flex h-8 w-full min-w-0 cursor-pointer items-center gap-2 rounded-control px-2 text-foreground text-sm no-underline outline-none",
      "transition-colors duration-(--duration-fast) ease-standard",
      "hover:bg-hover active:bg-hover aria-[current=page]:bg-nav-active aria-[current=page]:font-medium",
      "[&_svg]:size-icon-md [&_svg]:shrink-0 [&_svg]:text-muted-foreground aria-[current=page]:[&_svg]:text-foreground",
      "group-data-[collapsible=icon]/sidebar:justify-center group-data-[collapsible=icon]/sidebar:px-0",
      focusRing,
      touchTarget,
    ],
    label: "min-w-0 flex-1 truncate group-data-[collapsible=icon]/sidebar:sr-only",
    badge: "ms-auto tabular-nums group-data-[collapsible=icon]/sidebar:hidden!",
    subList: [
      "ms-4 flex min-w-0 flex-col gap-0.5 border-border border-s py-0.5 ps-2",
      "group-data-[collapsible=icon]/sidebar:hidden",
    ],
    subItem: [
      "flex h-7 w-full min-w-0 cursor-pointer items-center rounded-control px-2 text-muted-foreground text-sm no-underline outline-none",
      "transition-colors duration-(--duration-fast) ease-standard",
      "hover:bg-hover hover:text-foreground aria-[current=page]:font-medium aria-[current=page]:text-foreground",
      focusRing,
      touchTarget,
    ],
    trigger: [
      "inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-control text-foreground",
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-hover active:bg-hover",
      "[&_svg]:size-icon-md [&_svg]:shrink-0",
      focusRing,
      touchTarget,
    ],
    rail: [
      "absolute inset-y-0 z-10 hidden w-3 cursor-ew-resize outline-none sm:block",
      "after:absolute after:inset-y-0 after:start-1/2 after:w-px after:transition-colors after:duration-(--duration-fast) hover:after:bg-border",
      "group-data-[side=left]/sidebar:-end-1.5 group-data-[side=right]/sidebar:-start-1.5",
    ],
    inset: [
      "relative flex min-w-0 flex-1 flex-col bg-background",
      "peer-data-[variant=inset]:m-inset-gutter peer-data-[variant=inset]:rounded-3xl peer-data-[variant=inset]:bg-surface",
      "inset:m-inset-gutter inset:rounded-3xl inset:bg-surface",
    ],
    // The phone sheet is as wide as the sidebar and keeps its colour.
    sheet: "w-sidebar-width! max-w-[85vw]! bg-sidebar!",
  },
  variants: {
    variant: {
      // Flat by default, and on the inset ground when the page uses the inset layout style.
      default: {
        panel: [
          "group-data-[side=left]/sidebar:border-e group-data-[side=right]/sidebar:border-s border-border",
          "inset:border-0 inset:bg-inset-ground",
        ],
      },
      floating: {
        root: "p-2",
        panel:
          "rounded-[var(--overlay-radius,var(--radius-overlay))] border-[length:var(--overlay-border-width,var(--border-width-surface,1px))] border-[color:var(--overlay-border-color,var(--border-color-surface,var(--border)))] shadow-[shadow:var(--overlay-shadow,var(--shadow-overlay))]",
      },
      inset: { panel: "border-0 bg-inset-ground" },
    },
  },
  defaultVariants: { variant: "default" },
});

/** The cookie that keeps the collapsed state when no `storageKey` is given. */
export const defaultSidebarStorageKey = "kolam-sidebar-state";

/** A year, in seconds: how long the collapsed state is kept. */
const cookieMaxAge = 60 * 60 * 24 * 365;

/**
 * Reads the collapsed state from a cookie string, such as `document.cookie` or a request's Cookie
 * header: true when expanded, false when collapsed, undefined when nothing is stored. Pass the
 * result as `defaultOpen` on the server so the first render matches the person's last choice.
 */
export function sidebarStateFromCookie(
  cookie: string | null | undefined,
  storageKey: string = defaultSidebarStorageKey,
): boolean | undefined {
  if (!cookie) return undefined;
  for (const part of cookie.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name !== storageKey) continue;
    const value = decodeURIComponent(rest.join("="));
    if (value === "expanded") return true;
    if (value === "collapsed") return false;
  }
  return undefined;
}

/** The page's cookies, or nothing where the browser refuses them, as in a sandboxed frame. */
function readCookies(): string | undefined {
  try {
    return document.cookie;
  } catch {
    return undefined;
  }
}

function writeCookie(storageKey: string, open: boolean) {
  if (typeof document === "undefined") return;
  try {
    // biome-ignore lint/suspicious/noDocumentCookie: the server reads this cookie on the next render.
    document.cookie = `${storageKey}=${open ? "expanded" : "collapsed"}; path=/; max-age=${cookieMaxAge}; samesite=lax`;
  } catch {
    // Without cookies the choice still holds until the page is left.
  }
}

/** Below 640 px the sidebar is a sheet, matching Tailwind's `sm` breakpoint. */
const phoneQuery = "(width < 40rem)";

function subscribePhone(onChange: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const query = window.matchMedia(phoneQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** Whether the screen is narrower than 640 px. False on the server and in the first render. */
export function useIsPhone(): boolean {
  return useSyncExternalStore(
    subscribePhone,
    () => (typeof window !== "undefined" && window.matchMedia?.(phoneQuery).matches) || false,
    () => false,
  );
}

/** Focus in a text field keeps Cmd/Ctrl + B for the field (bold, for example). */
function isTextEntry(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest("input, textarea, select, [contenteditable]:not([contenteditable=false])"),
  );
}

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export type SidebarCollapsible = "icon" | "offcanvas" | "none";

export interface SidebarState {
  /** Expanded (true) or collapsed (false) on screens 640 px and wider. */
  open: boolean;
  setOpen: (open: boolean) => void;
  /** The sheet on screens under 640 px. */
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  /** Whether the screen is under 640 px, where the sidebar is a sheet. */
  isMobile: boolean;
  /** Collapses or expands the sidebar, or opens or closes the sheet on a phone. */
  toggle: () => void;
}

interface SidebarController extends SidebarState {
  /** The sidebar sets how it collapses, so the shortcut and trigger respect "none". */
  collapsibleRef: { current: SidebarCollapsible };
}

export const SidebarContext = createContext<SidebarController | null>(null);

/** The open state, the sheet and the toggle of the nearest sidebar, for custom triggers. */
export function useSidebar(): SidebarState {
  const context = useContext(SidebarContext);
  if (!context) throw new Error("useSidebar needs a SidebarProvider or a Sidebar above it.");
  return context;
}

export interface SidebarControllerOptions {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  storageKey?: string;
  /** Off when an outer provider already owns the state. */
  enabled?: boolean;
}

/**
 * Owns a sidebar's state: expanded or collapsed (kept in a cookie), the phone sheet, and the
 * Cmd/Ctrl + B shortcut anywhere on the page except in text fields.
 */
export function useSidebarController({
  open: controlled,
  defaultOpen = true,
  onOpenChange,
  storageKey = defaultSidebarStorageKey,
  enabled = true,
}: SidebarControllerOptions): SidebarController {
  const [inner, setInner] = useState(defaultOpen);
  const [openMobile, setOpenMobile] = useState(false);
  const isMobile = useIsPhone();
  const collapsibleRef = useRef<SidebarCollapsible>("icon");
  const open = controlled ?? inner;

  // The stored choice wins over defaultOpen. Read after mount so server and client renders match.
  useIsomorphicLayoutEffect(() => {
    if (!enabled || controlled !== undefined) return;
    const stored = sidebarStateFromCookie(readCookies(), storageKey);
    if (stored !== undefined) setInner(stored);
  }, [enabled, storageKey]);

  const setOpen = useCallback(
    (next: boolean) => {
      if (controlled === undefined) setInner(next);
      writeCookie(storageKey, next);
      onOpenChange?.(next);
    },
    [controlled, storageKey, onOpenChange],
  );

  const latest = useRef({ open, openMobile, isMobile, setOpen });
  latest.current = { open, openMobile, isMobile, setOpen };
  const toggle = useCallback(() => {
    const now = latest.current;
    if (now.isMobile) setOpenMobile(!now.openMobile);
    else if (collapsibleRef.current !== "none") now.setOpen(!now.open);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "b" || !(event.metaKey || event.ctrlKey)) return;
      if (event.altKey || event.shiftKey || event.defaultPrevented) return;
      if (isTextEntry(event.target)) return;
      event.preventDefault();
      toggle();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled, toggle]);

  return useMemo(
    () => ({ open, setOpen, openMobile, setOpenMobile, isMobile, toggle, collapsibleRef }),
    [open, setOpen, openMobile, isMobile, toggle],
  );
}

/** What the parts inside one sidebar panel need: how it looks now and the current path. */
export interface SidebarPanelState {
  /** Collapsed to icons: labels hide and items show their name in a tooltip. */
  iconMode: boolean;
  currentPath?: string;
  side: "left" | "right";
  /** Closes the phone sheet after a link is clicked, also when a router handles the click. */
  onNavigate: () => void;
}

export const SidebarPanelContext = createContext<SidebarPanelState>({
  iconMode: false,
  side: "left",
  onNavigate: () => {},
});

/** Whether an item is the current page: its own `active`, or its href matching the path. */
export function isCurrent(
  active: boolean | undefined,
  href: string | undefined,
  currentPath: string | undefined,
): boolean {
  if (active !== undefined) return active;
  return href !== undefined && currentPath !== undefined && href === currentPath;
}

export interface SidebarProviderProps extends ComponentProps<"div"> {
  /** Expanded (true) or collapsed (false), when you control it. */
  open?: boolean;
  /** Expanded at first unless the person collapsed it before (the cookie wins). Default true. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The cookie that keeps the collapsed state; default 'kolam-sidebar-state'. */
  storageKey?: string;
}

export interface SidebarProps {
  /** The cookie that keeps the collapsed state; default 'kolam-sidebar-state'. Used when no SidebarProvider is above. */
  storageKey?: string;
  /** "icon" collapses to 56 px icons, "offcanvas" hides it, "none" keeps it expanded. */
  collapsible?: SidebarCollapsible;
  /** "inset" follows the layout style; never set it per instance to mix styles. */
  variant?: "default" | "floating" | "inset";
  /** Expanded at first unless the person collapsed it before. Used when no SidebarProvider is above. */
  defaultOpen?: boolean;
  side?: "left" | "right";
  /** The page being shown: the item whose href matches gets aria-current="page". */
  currentPath?: string;
  /** Names the navigation landmark; default "Main". */
  "aria-label"?: string;
  className?: string;
  children?: ReactNode;
}

export interface SidebarSectionProps extends ComponentProps<"div"> {}

export interface SidebarGroupProps {
  /** The group's heading, such as "Workspace". */
  label: ReactNode;
  /** The heading becomes a button that collapses and expands the group (Enter or Space). */
  collapsible?: boolean;
  /** Whether a collapsible group starts expanded. Default true. */
  defaultOpen?: boolean;
  /** SidebarItem elements. */
  children?: ReactNode;
  className?: string;
}

export interface SidebarItemProps
  extends Omit<ComponentProps<"a">, "children" | "aria-current" | "ref"> {
  href?: string;
  /** Shown before the label, and alone when the sidebar is collapsed to icons. */
  icon?: ReactNode;
  /** A count after the label, such as unread items. Hidden when collapsed. */
  badge?: ReactNode;
  /** Marks the item as the current page, whatever the path. */
  active?: boolean;
  /** SidebarSubItem elements, nested under the item. Hidden when collapsed. */
  subItems?: ReactNode;
  /** The label, also shown in the tooltip when collapsed. */
  children: ReactNode;
}

export interface SidebarSubItemProps
  extends Omit<ComponentProps<"a">, "children" | "aria-current" | "ref"> {
  href?: string;
  active?: boolean;
  children: ReactNode;
}

export interface SidebarTriggerProps extends Omit<ComponentProps<"button">, "children"> {
  children?: ReactNode;
}
