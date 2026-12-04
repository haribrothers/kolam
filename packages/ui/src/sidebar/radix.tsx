"use client";

import { Collapsible, Dialog, Tooltip } from "radix-ui";
import { type MouseEvent, useContext, useEffect, useId, useState } from "react";
import {
  isCurrent,
  SidebarContext,
  type SidebarGroupProps,
  type SidebarItemProps,
  SidebarPanelContext,
  type SidebarProps,
  type SidebarProviderProps,
  type SidebarSectionProps,
  type SidebarSubItemProps,
  type SidebarTriggerProps,
  sidebarStyles,
  useSidebar,
  useSidebarController,
} from "./styles";

const styles = sidebarStyles();

/**
 * Holds the sidebar's state for a whole layout, so a SidebarTrigger in the page header can reach
 * it. Cmd/Ctrl + B toggles the sidebar anywhere on the page except in text fields.
 */
export function SidebarProvider({
  open,
  defaultOpen,
  onOpenChange,
  storageKey,
  className,
  children,
  ...props
}: SidebarProviderProps) {
  const controller = useSidebarController({ open, defaultOpen, onOpenChange, storageKey });
  return (
    <SidebarContext value={controller}>
      <div data-slot="sidebar-wrapper" className={styles.wrapper({ className })} {...props}>
        {children}
      </div>
    </SidebarContext>
  );
}

/**
 * The main navigation for an app: 240 px expanded, 56 px collapsed to icons. Under 640 px it
 * leaves the layout and opens as a sheet from its side.
 */
export function Sidebar({
  storageKey,
  collapsible = "icon",
  variant = "default",
  defaultOpen,
  side = "left",
  currentPath,
  "aria-label": ariaLabel = "Main",
  className,
  children,
}: SidebarProps) {
  const outer = useContext(SidebarContext);
  const own = useSidebarController({ defaultOpen, storageKey, enabled: outer === null });
  const sidebar = outer ?? own;
  const { open, openMobile, setOpenMobile, isMobile } = sidebar;

  useEffect(() => {
    sidebar.collapsibleRef.current = collapsible;
  }, [sidebar, collapsible]);

  const collapsed = collapsible !== "none" && !open;
  const { root, panel } = sidebarStyles({ variant });
  const panelState = {
    iconMode: collapsed && collapsible === "icon",
    currentPath,
    side,
    onNavigate: () => {},
  };

  const content = (
    <div
      data-slot="sidebar"
      data-state={collapsed ? "collapsed" : "expanded"}
      data-collapsible={collapsed ? collapsible : ""}
      data-variant={variant}
      data-side={side}
      className={root({ className })}
    >
      <SidebarPanelContext value={panelState}>
        <nav aria-label={ariaLabel} data-slot="sidebar-panel" className={panel()}>
          {children}
        </nav>
      </SidebarPanelContext>
    </div>
  );

  return (
    <SidebarContext value={sidebar}>
      <Tooltip.Provider delayDuration={300}>
        {content}
        <Dialog.Root open={isMobile && openMobile} onOpenChange={(next) => setOpenMobile(next)}>
          <Dialog.Portal>
            <Dialog.Overlay className={styles.backdrop()} />
            <Dialog.Content
              data-slot="sidebar-sheet"
              data-side={side}
              data-variant={variant}
              aria-describedby={undefined}
              className={styles.sheet()}
            >
              <Dialog.Title className="sr-only">Navigation</Dialog.Title>
              <Dialog.Close className="sr-only">Close navigation</Dialog.Close>
              <div data-state="expanded" data-side={side} className="group/sidebar contents">
                <SidebarPanelContext
                  value={{ ...panelState, iconMode: false, onNavigate: () => setOpenMobile(false) }}
                >
                  <nav aria-label={ariaLabel} className={styles.sheetPanel()}>
                    {children}
                  </nav>
                </SidebarPanelContext>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </Tooltip.Provider>
    </SidebarContext>
  );
}

/** The top of the sidebar: a logo, a workspace switcher or a search field. */
export function SidebarHeader({ className, ...props }: SidebarSectionProps) {
  return <div data-slot="sidebar-header" className={styles.header({ className })} {...props} />;
}

/** The scrolling middle of the sidebar that holds the groups. */
export function SidebarContent({ className, ...props }: SidebarSectionProps) {
  return <div data-slot="sidebar-content" className={styles.content({ className })} {...props} />;
}

/** The bottom of the sidebar: the account, help or a plan notice. */
export function SidebarFooter({ className, ...props }: SidebarSectionProps) {
  return <div data-slot="sidebar-footer" className={styles.footer({ className })} {...props} />;
}

/** Items under a label. A collapsible group's label is a button that hides and shows them. */
export function SidebarGroup({
  label,
  collapsible = false,
  defaultOpen = true,
  children,
  className,
}: SidebarGroupProps) {
  const labelId = useId();
  const { iconMode } = useContext(SidebarPanelContext);
  const [open, setOpen] = useState(defaultOpen);

  if (!collapsible) {
    return (
      // biome-ignore lint/a11y/useSemanticElements: a labelled group of links, not a form fieldset.
      <div
        role="group"
        aria-labelledby={labelId}
        data-slot="sidebar-group"
        className={styles.group({ className })}
      >
        <div id={labelId} className={styles.groupLabel()}>
          {label}
        </div>
        <ul className={styles.list()}>{children}</ul>
      </div>
    );
  }
  // Collapsed to icons, every item stays reachable whatever its group's state.
  return (
    <Collapsible.Root
      open={iconMode || open}
      onOpenChange={(next) => setOpen(next)}
      role="group"
      aria-labelledby={labelId}
      data-slot="sidebar-group"
      className={styles.group({ className })}
    >
      <Collapsible.Trigger id={labelId} className={styles.groupTrigger()}>
        {label}
        <ChevronIcon />
      </Collapsible.Trigger>
      <Collapsible.Content asChild>
        <ul className={styles.list()}>{children}</ul>
      </Collapsible.Content>
    </Collapsible.Root>
  );
}

/**
 * A link in the sidebar with an icon, a label and an optional count. The current page gets
 * aria-current="page" and the nav-active fill. Collapsed to icons, it shows its name in a tooltip
 * on hover and focus.
 */
export function SidebarItem({
  href,
  icon,
  badge,
  active,
  subItems,
  children,
  className,
  onClick,
  ...props
}: SidebarItemProps) {
  const { iconMode, currentPath, side, onNavigate } = useContext(SidebarPanelContext);
  const current = isCurrent(active, href, currentPath);
  const [tooltipOpen, setTooltipOpen] = useState(false);
  return (
    <li data-slot="sidebar-item" className="flex min-w-0 flex-col gap-0.5">
      <Tooltip.Root open={iconMode && tooltipOpen} onOpenChange={setTooltipOpen}>
        <Tooltip.Trigger asChild>
          <a
            href={href}
            aria-current={current ? "page" : undefined}
            className={styles.item({ className })}
            onClick={(event: MouseEvent<HTMLAnchorElement>) => {
              onClick?.(event);
              onNavigate();
            }}
            {...props}
          >
            {icon}
            <span className={styles.label()}>{children}</span>
            {/* The space keeps the label and the count apart in the accessible name: "Inbox 4". */}
            {badge != null ? (
              <>
                {" "}
                <span className={styles.badge()}>{badge}</span>
              </>
            ) : null}
          </a>
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content
            data-slot="sidebar-tooltip"
            side={side === "left" ? "right" : "left"}
            sideOffset={8}
            className={styles.tooltip()}
          >
            {children}
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
      {subItems ? <ul className={styles.subList()}>{subItems}</ul> : null}
    </li>
  );
}

/** A nested link under a SidebarItem, such as a report under Reports. */
export function SidebarSubItem({
  href,
  active,
  children,
  className,
  onClick,
  ...props
}: SidebarSubItemProps) {
  const { currentPath, onNavigate } = useContext(SidebarPanelContext);
  return (
    <li data-slot="sidebar-sub-item">
      <a
        href={href}
        aria-current={isCurrent(active, href, currentPath) ? "page" : undefined}
        className={styles.subItem({ className })}
        onClick={(event) => {
          onClick?.(event);
          onNavigate();
        }}
        {...props}
      >
        {children}
      </a>
    </li>
  );
}

/**
 * The button that collapses and expands the sidebar, or opens it as a sheet under 640 px. Put it
 * in the page header, inside the same SidebarProvider.
 */
export function SidebarTrigger({
  className,
  children,
  onClick,
  "aria-label": ariaLabel = "Toggle sidebar",
  ...props
}: SidebarTriggerProps) {
  const { open, openMobile, isMobile, toggle } = useSidebar();
  return (
    <button
      type="button"
      data-slot="sidebar-trigger"
      aria-label={ariaLabel}
      aria-expanded={isMobile ? openMobile : open}
      className={styles.trigger({ className })}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) toggle();
      }}
      {...props}
    >
      {children ?? <PanelIcon />}
    </button>
  );
}

/**
 * A thin strip on the sidebar's edge that toggles it on click. It is for the mouse only, so it is
 * hidden from screen readers and the Tab order; the trigger and Cmd/Ctrl + B do the same.
 */
export function SidebarRail({ className }: { className?: string }) {
  const { toggle } = useSidebar();
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      title="Toggle sidebar"
      data-slot="sidebar-rail"
      className={styles.rail({ className })}
      onClick={toggle}
    />
  );
}

/** The page next to the sidebar. In the inset style it becomes a rounded panel on the ground. */
export function SidebarInset({ className, ...props }: SidebarSectionProps) {
  return <div data-slot="sidebar-inset" className={styles.inset({ className })} {...props} />;
}

function ChevronIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function PanelIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16" />
    </svg>
  );
}
