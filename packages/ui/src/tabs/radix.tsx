"use client";

import { Tabs as RadixTabs } from "radix-ui";
import { useContext, useMemo } from "react";
import {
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
      <RadixTabs.Root
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        orientation={orientation}
        activationMode={activationMode}
        data-slot="tabs"
        data-variant={variant}
        className={tabsStyles(settings).root({ className })}
      >
        {children}
      </RadixTabs.Root>
    </TabsContext>
  );
}

/** The row of tabs. It scrolls sideways when it is wider than the screen. */
export function TabsList({ children, className, ...aria }: TabsListProps) {
  const settings = useContext(TabsContext);
  const styles = tabsStyles(settings);
  const [scroller, fade] = useScrollFade();
  useIndicatorMove(scroller);
  return (
    <div
      ref={scroller}
      data-slot="tabs-scroller"
      data-fade-start={fade.start ? "" : undefined}
      data-fade-end={fade.end ? "" : undefined}
      className={styles.scroller()}
    >
      <RadixTabs.List data-slot="tabs-list" className={styles.list({ className })} {...aria}>
        {children}
      </RadixTabs.List>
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
  render: _,
  asChild,
  ...data
}: TabsTabProps) {
  const styles = tabsStyles(useContext(TabsContext));
  if (asChild) {
    // The child is the tab, so it holds the label and there is no count beside it.
    return (
      <RadixTabs.Trigger
        value={value}
        disabled={disabled}
        asChild
        // A tab that is a link moves to another page, so it has no panel here to point at.
        aria-controls={undefined}
        data-slot="tabs-tab"
        className={styles.tab({ className })}
        {...data}
      >
        {children}
      </RadixTabs.Trigger>
    );
  }
  return (
    <RadixTabs.Trigger
      value={value}
      disabled={disabled}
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
    </RadixTabs.Trigger>
  );
}

/** The content shown while its tab is open. */
export function TabsPanel({ value, children, className, focusable = true }: TabsPanelProps) {
  const styles = tabsStyles(useContext(TabsContext));
  return (
    <RadixTabs.Content
      value={value}
      data-slot="tabs-panel"
      tabIndex={focusable ? undefined : -1}
      className={styles.panel({ className })}
    >
      {children}
    </RadixTabs.Content>
  );
}
