"use client";

import { useDirection } from "@base-ui/react/direction-provider";
import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { useContext, useMemo } from "react";
import {
  moveToEnabledTab,
  TabsContext,
  type TabsListProps,
  type TabsPanelProps,
  type TabsProps,
  type TabsTabProps,
  tabsStyles,
  useIndicatorMove,
  useScrollFade,
} from "./styles";

/**
 * Switches between sections of one page. Arrows move between tabs and Home and End go to the
 * ends; the panel follows focus unless `activationMode` is `manual`.
 */
export function Tabs({
  value,
  defaultValue,
  onValueChange,
  variant = "underline",
  orientation = "horizontal",
  activationMode = "automatic",
  size = "md",
  className,
  children,
}: TabsProps) {
  const settings = useMemo(
    () => ({ variant, orientation, size, activationMode }),
    [variant, orientation, size, activationMode],
  );
  return (
    <TabsContext value={settings}>
      <BaseTabs.Root
        value={value}
        defaultValue={defaultValue}
        onValueChange={(next) => onValueChange?.(String(next))}
        orientation={orientation}
        data-slot="tabs"
        data-variant={variant}
        className={tabsStyles(settings).root({ className })}
      >
        {children}
      </BaseTabs.Root>
    </TabsContext>
  );
}

/** The row of tabs. It scrolls sideways when it is wider than the screen. */
export function TabsList({ children, className, ...aria }: TabsListProps) {
  const settings = useContext(TabsContext);
  const styles = tabsStyles(settings);
  const [scroller, fade] = useScrollFade();
  useIndicatorMove(scroller);
  const direction = useDirection();
  return (
    <div
      ref={scroller}
      data-slot="tabs-scroller"
      data-fade-start={fade.start ? "" : undefined}
      data-fade-end={fade.end ? "" : undefined}
      className={styles.scroller()}
    >
      <BaseTabs.List
        activateOnFocus={settings.activationMode === "automatic"}
        // Base UI lets the arrows land on a disabled tab; Kolam skips it, as Radix does.
        onKeyDownCapture={(event) => {
          if (moveToEnabledTab(event, settings.orientation, direction)) event.stopPropagation();
        }}
        data-slot="tabs-list"
        className={styles.list({ className })}
        {...aria}
      >
        {children}
      </BaseTabs.List>
    </div>
  );
}

/** One tab. */
export function TabsTab({
  value,
  children,
  count,
  disabled,
  className,
  render,
  asChild: _,
  ...data
}: TabsTabProps) {
  const styles = tabsStyles(useContext(TabsContext));
  return (
    <BaseTabs.Tab
      value={value}
      disabled={disabled}
      {...(render ? { render, nativeButton: false } : {})}
      data-slot="tabs-tab"
      className={styles.tab({ className })}
      {...data}
    >
      {children}
      {count != null ? (
        <>
          {" "}
          <span className={styles.count()}>{count}</span>
        </>
      ) : null}
    </BaseTabs.Tab>
  );
}

/** The content shown while its tab is open. */
export function TabsPanel({ value, children, className, focusable = true }: TabsPanelProps) {
  const styles = tabsStyles(useContext(TabsContext));
  return (
    <BaseTabs.Panel
      value={value}
      data-slot="tabs-panel"
      tabIndex={focusable ? undefined : -1}
      className={styles.panel({ className })}
    >
      {children}
    </BaseTabs.Panel>
  );
}
