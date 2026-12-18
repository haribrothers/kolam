"use client";

import { Button } from "@internal/ui/components/button";
import { Drawer, DrawerBody, DrawerContent, DrawerHeader } from "@internal/ui/components/drawer";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@internal/ui/components/tabs";
import Link from "next/link";
import {
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  CloseIcon,
  CodeIcon,
  ExpandIcon,
  PanelRightIcon,
  PreviewIcon,
  SlidersIcon,
} from "@/components/site/icons";
import { markExpanded } from "@/lib/live-playground/expanded";

/** The sticky site header's height: the stage sits just under it while the phone sheet is open. */
const headerHeight = 64;

/** The phone sheet's heights, as shares of the visible screen, half first. */
const sheetShares = [0.45, 0.85];

/** The least height the stage keeps above the phone sheet. */
const minStageHeight = 200;

/** The bottom safe-area inset (the home indicator), in pixels. */
function safeAreaBottom(): number {
  const probe = document.createElement("div");
  probe.style.cssText =
    "position:fixed;visibility:hidden;pointer-events:none;padding-bottom:env(safe-area-inset-bottom)";
  document.body.append(probe);
  const inset = Number.parseFloat(getComputedStyle(probe).paddingBottom) || 0;
  probe.remove();
  return inset;
}

/**
 * The phone sheet's half and full heights, in pixels: shares of the visible screen plus the bottom
 * safe-area inset. Measured when the sheet opens, so a keyboard that comes up later, shrinking the
 * visible screen, leaves the sheet at its height.
 */
function measureSheet(): number[] {
  const screen = window.visualViewport?.height ?? window.innerHeight;
  const inset = safeAreaBottom();
  return sheetShares.map((share) => Math.round(screen * share + inset));
}

/** Elements Tab can reach. */
const tabbable =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Whether the window is at least 640 px wide, where the rail sits beside the stage. */
export function useWide(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(min-width: 640px)");
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(min-width: 640px)").matches,
    () => true,
  );
}

/** One tab of the rail and of the phone sheet. */
export interface FrameRailTab<T extends string = string> {
  value: T;
  label: string;
  /** How many settings on it are changed, shown beside the label when there are any. */
  changed?: number;
  content: ReactNode;
}

/** The number of changed settings, on a rail tab and on the phone's Customise button. */
function ChangedCount({ count, testId }: { count: number; testId: string }) {
  if (count <= 0) return null;
  return (
    <span
      data-testid={testId}
      className="rounded-full bg-accent-subtle px-1.5 font-medium text-accent-text text-xs tabular-nums"
    >
      <span className="sr-only">, </span>
      {count}
      <span className="sr-only"> changed</span>
    </span>
  );
}

/** On an expanded page: the item's name in the bar, and the way back to the item's page. */
export interface ExpandedFrame {
  title: string;
  /** The item's page with the current settings in its query string. */
  closeHref: string;
}

/**
 * Opens a playground on its own full-width page, with the current settings in the address. A
 * link, so it can open in a new tab.
 */
export function ExpandLink({
  href,
  iconOnly = false,
  iconOnPhone = false,
  className,
}: {
  href: string;
  /** Only the icon, with its name as a tooltip, where the bar has no room for the word. */
  iconOnly?: boolean;
  /** Under 640 px only the icon shows; the word stays as its name. */
  iconOnPhone?: boolean;
  className?: string;
}) {
  return (
    <Button
      variant="outline"
      size={iconOnly ? "icon" : "sm"}
      aria-label={iconOnly ? "Expand" : undefined}
      title={iconOnly ? "Expand" : undefined}
      className={`${iconOnly ? "size-control-sm" : "gap-1.5"} ${
        iconOnPhone ? "max-sm:w-control-sm max-sm:px-0" : ""
      } ${className ?? ""}`}
      render={<Link href={href} prefetch={false} onClick={markExpanded} data-testid="expand" />}
    >
      <ExpandIcon className="size-3.5" />
      {iconOnly ? null : <span className={iconOnPhone ? "max-sm:sr-only" : undefined}>Expand</span>}
    </Button>
  );
}

export interface PlaygroundFrameProps<T extends string> {
  /** The name of the playground's region, such as "Button preview". */
  label: string;
  id?: string;
  className?: string;
  /** `data-*` attributes of the region, such as its test id. */
  attributes?: Readonly<Record<`data-${string}`, string | undefined>>;
  /** The open view. */
  view: "preview" | "code";
  onViewChange: (view: "preview" | "code") => void;
  /** Follows the Preview and Code tabs in the bar, such as the example select. */
  bar?: ReactNode;
  /** The end of the bar, after the phone's Customise button: Replay, Expand, the copy buttons. */
  actions?: ReactNode;
  /** The stage. `fill` says to take the height it is given on a phone too. */
  stage: (state: { fill: boolean }) => ReactNode;
  /** The Code tab, which takes the full width. */
  code: ReactNode;
  /** The rail's tabs, in order. */
  railTabs: readonly FrameRailTab<T>[];
  railTab: T;
  onRailTabChange: (tab: T) => void;
  railOpen: boolean;
  onRailOpenChange: (open: boolean) => void;
  /** Sets the open rail tab back. */
  onReset: () => void;
  /** Read out politely when it changes. */
  announcement?: string;
  /** Fills the window, on a page of its own, instead of sitting in an item's page. */
  expanded?: ExpandedFrame;
}

/**
 * The frame every playground on the site uses: a bar with the Preview and Code tabs, the stage or
 * the code, and the Customise rail with its tabs. From 640 px the block is 560 px high, whatever
 * is in it; the stage, the rail and the code scroll on their own, the rail folds to a strip at the
 * right edge, and the Code tab hides it. Under 640 px a Customise button in the bar opens the same
 * tabs in a non-modal sheet from the bottom: the stage stays in view and usable above it, and the
 * sheet stays open until the reader closes it.
 *
 * Expanded, it fills the window: the bar starts with the item's name and ends with Close, the
 * folded rail leaves the stage the whole width with one button at the edge, and the phone's sheet
 * opens over the lower part of the stage.
 */
export function PlaygroundFrame<T extends string>({
  label,
  id,
  className,
  attributes,
  view,
  onViewChange,
  bar,
  actions,
  stage,
  code,
  railTabs,
  railTab,
  onRailTabChange,
  railOpen,
  onRailOpenChange,
  onReset,
  announcement = "",
  expanded,
}: PlaygroundFrameProps<T>) {
  const wide = useWide();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetHeights, setSheetHeights] = useState<number[]>([]);
  const [sheetSnap, setSheetSnap] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const customiseButton = useRef<HTMLButtonElement>(null);
  const sheetHeader = useRef<HTMLDivElement>(null);
  const previewArea = useRef<HTMLDivElement>(null);
  const barElement = useRef<HTMLDivElement>(null);
  // What stays above the stage while the sheet is open: the site header, or the expanded bar.
  const [above, setAbove] = useState(headerHeight);
  const sheetId = useId();
  const headingId = useId();
  const railId = useId();
  // The sheet opens with focus on the selected tab.
  const selectedTab = useMemo<RefObject<HTMLElement | null>>(
    () => ({
      get current() {
        return (
          sheetHeader.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]') ??
          null
        );
      },
    }),
    [],
  );
  const codeTab = view === "code";
  // The phone sheet: open until the reader closes it, never on the Code tab or from 640 px.
  const phoneSheet = sheetOpen && !wide && !codeTab;
  const halfSheet = sheetHeights[0];
  const sheetHeight = phoneSheet ? (sheetHeights[sheetSnap] ?? halfSheet) : undefined;
  const changed = railTabs.reduce((sum, tab) => sum + (tab.changed ?? 0), 0);

  const toggleSheet = () => {
    if (sheetOpen) {
      setSheetOpen(false);
      return;
    }
    setSheetHeights(measureSheet());
    if (expanded) setAbove(barElement.current?.offsetHeight ?? 0);
    setSheetSnap(0);
    setSheetOpen(true);
  };

  // While the sheet is open the page gets room at the bottom, so anything can scroll clear of it.
  // An expanded page never scrolls: its stage shrinks to what is left above the sheet.
  const fillsWindow = expanded !== undefined;
  useLayoutEffect(() => {
    if (sheetHeight === undefined || fillsWindow) return;
    const body = document.body;
    const before = body.style.paddingBottom;
    body.style.paddingBottom = `${sheetHeight}px`;
    return () => {
      body.style.paddingBottom = before;
    };
  }, [sheetHeight, fillsWindow]);

  // Opening the sheet brings the stage up to just under the header.
  useLayoutEffect(() => {
    if (!phoneSheet || fillsWindow || !previewArea.current) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: previewArea.current.getBoundingClientRect().top + window.scrollY - headerHeight,
      behavior: reduce ? "instant" : "smooth",
    });
  }, [phoneSheet, fillsWindow]);

  // Turning the phone measures the sheet again; a keyboard, which changes only the height, doesn't.
  useEffect(() => {
    if (!sheetOpen) return;
    let width = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      setSheetHeights(measureSheet());
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [sheetOpen]);

  // The sheet sits at the end of the page, so Tab past its last control goes back to the
  // Customise button, and the next Tab on to what follows it in the bar.
  useEffect(() => {
    if (!phoneSheet) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || event.shiftKey) return;
      const panel = document.getElementById(sheetId);
      if (!panel || !(document.activeElement instanceof HTMLElement)) return;
      const focusable = [...panel.querySelectorAll<HTMLElement>(tabbable)].filter(
        (element) => element.tabIndex >= 0 && element.getClientRects().length > 0,
      );
      if (focusable.at(-1) !== document.activeElement) return;
      event.preventDefault();
      customiseButton.current?.focus({ preventScroll: true });
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [phoneSheet, sheetId]);

  // From 640 px the sheet gives way to the rail beside the stage, open on the same tab.
  useEffect(() => {
    if (!wide || !sheetOpen) return;
    setSheetOpen(false);
    onRailOpenChange(true);
  }, [wide, sheetOpen, onRailOpenChange]);

  // Another tab starts at its top.
  useEffect(() => {
    if (railTab) setScrolled(false);
  }, [railTab]);

  const pickTab = (value: string | null) => {
    const next = railTabs.find((tab) => tab.value === value);
    if (next) onRailTabChange(next.value);
  };
  const tabTriggers = railTabs.map((tab) => (
    <TabsTab key={tab.value} value={tab.value} className="gap-1.5">
      {tab.label}
      <ChangedCount count={tab.changed ?? 0} testId={`${tab.value}-count`} />
    </TabsTab>
  ));
  const tabPanels = railTabs.map((tab) => (
    <TabsPanel key={tab.value} value={tab.value}>
      {tab.content}
    </TabsPanel>
  ));

  const rail = (
    <section
      aria-labelledby={headingId}
      data-testid="customise-panel"
      className={`flex min-h-0 flex-1 flex-col border-border border-s ${railOpen ? "" : "hidden"}`}
    >
      <Tabs value={railTab} onValueChange={pickTab} className="flex min-h-0 flex-1 flex-col gap-0">
        <div
          className={`relative z-10 flex h-11.25 items-center gap-3 border-border border-b px-4 ${
            scrolled ? "shadow-segment" : ""
          }`}
        >
          <h2 id={headingId} className="sr-only">
            Customise
          </h2>
          <TabsList
            aria-label="Customise"
            className="self-stretch border-b-0 [&_[role=tab]]:h-11.25"
          >
            {tabTriggers}
          </TabsList>
          <div className="ms-auto flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={onReset}>
              Reset
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Hide customise panel"
              aria-expanded={true}
              aria-controls={railId}
              onClick={() => onRailOpenChange(false)}
              className="size-8"
            >
              <PanelRightIcon className="size-4" />
            </Button>
          </div>
        </div>
        <div
          data-testid="rail-scroll"
          onScroll={(event) => setScrolled(event.currentTarget.scrollTop > 0)}
          className="min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-5"
        >
          {tabPanels}
        </div>
      </Tabs>
    </section>
  );

  // Under 640 px: the same tabs in a non-modal sheet. It has no scrim, so the stage above stays
  // usable, and it closes only from its close button, Esc, a drag down, Customise or the Code tab.
  const phoneCustomise = wide ? null : (
    <Drawer
      open={phoneSheet}
      onOpenChange={(next) => {
        if (!next) setSheetOpen(false);
      }}
      modal={false}
      snapPoints={sheetHeights.length > 0 ? sheetHeights : sheetShares}
      onSnapChange={setSheetSnap}
    >
      <DrawerContent
        id={sheetId}
        aria-label="Customise"
        initialFocus={selectedTab}
        finalFocus={customiseButton}
        handleLabels={{ expand: "Expand customise panel", collapse: "Shrink customise panel" }}
      >
        <div data-testid="customise-sheet" className="flex min-h-0 flex-1 flex-col">
          <Tabs
            value={railTab}
            onValueChange={pickTab}
            className="flex min-h-0 flex-1 flex-col gap-0"
          >
            <DrawerHeader
              ref={sheetHeader}
              dragArea
              className="h-12 flex-row items-stretch gap-1 border-border border-b py-0 ps-4 pe-2"
            >
              <TabsList
                aria-label="Customise"
                className="self-stretch border-b-0 [&_[role=tab]]:h-12 [&_[role=tab]]:text-base"
              >
                {tabTriggers}
              </TabsList>
              <div className="ms-auto flex items-center gap-0.5">
                <Button variant="ghost" size="sm" onClick={onReset}>
                  Reset
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Close customise panel"
                  onClick={() => setSheetOpen(false)}
                  className="size-10"
                >
                  <CloseIcon className="size-4.5" />
                </Button>
              </div>
            </DrawerHeader>
            {/* The panel is as tall as its full height; at half, the part below the screen is
                padding, so the last control can still scroll into view. */}
            <DrawerBody
              data-testid="sheet-scroll"
              className="pt-4 pb-[calc(var(--drawer-offset,0px)+1.25rem)]"
            >
              {tabPanels}
            </DrawerBody>
          </Tabs>
        </div>
      </DrawerContent>
    </Drawer>
  );

  return (
    <>
      <section
        {...attributes}
        id={id}
        aria-label={label}
        className={`overflow-hidden ${
          expanded ? "flex h-dvh flex-col" : "rounded-card border border-border"
        } ${className ?? ""}`}
      >
        <Tabs
          value={view}
          onValueChange={(value) => {
            onViewChange(value === "code" ? "code" : "preview");
            if (value === "code") setSheetOpen(false);
          }}
          variant="pill"
          size="sm"
          className={expanded ? "min-h-0 flex-1 gap-0" : "gap-0"}
        >
          <div
            ref={barElement}
            data-testid="playground-bar"
            className={`flex shrink-0 flex-wrap items-center gap-2 border-border border-b p-2 ${
              // The break between the phone's two rows has a gap on either side of it.
              expanded ? "max-sm:gap-y-1" : ""
            }`}
          >
            {expanded ? (
              // On a phone the name shares the first row with the actions and Close.
              <h1 className="m-0 min-w-0 truncate ps-2 pe-2 font-semibold text-base text-foreground max-sm:flex-1">
                {expanded.title}
              </h1>
            ) : null}
            {/* On phones the two tabs share the full width. */}
            <div
              className={`sm:w-max sm:[&_[data-slot=tabs-scroller]]:w-auto ${
                expanded
                  ? "max-sm:order-3 max-sm:flex-1"
                  : "w-full [&_[data-slot=tabs-scroller]]:w-full"
              }`}
            >
              <TabsList aria-label="Preview or code" className="w-full sm:w-max">
                <TabsTab value="preview" className="flex-1 gap-1.5 px-3 sm:flex-none">
                  <PreviewIcon className="size-3.5 shrink-0" />
                  Preview
                </TabsTab>
                <TabsTab value="code" className="flex-1 gap-1.5 px-3 sm:flex-none">
                  <CodeIcon className="size-3.5 shrink-0" />
                  Code
                </TabsTab>
              </TabsList>
            </div>
            {expanded ? (
              <>
                <span aria-hidden="true" className="order-2 basis-full sm:hidden" />
                <div className="contents max-sm:[&>*]:order-4">{bar}</div>
              </>
            ) : (
              bar
            )}
            {/* On phones Customise opens the sheet; the Code tab has nothing to customise. */}
            <Button
              ref={customiseButton}
              variant="outline"
              size="sm"
              aria-expanded={phoneSheet}
              aria-controls={sheetId}
              onClick={toggleSheet}
              data-testid="customise-button"
              className={`gap-1.5 aria-expanded:bg-muted aria-expanded:ring-1 aria-expanded:ring-foreground sm:hidden ${
                codeTab ? "hidden" : ""
              } ${expanded ? "max-sm:order-5" : ""}`}
            >
              <SlidersIcon className="size-3.5" />
              {/* The expanded bar has room for the icon alone. */}
              <span className={expanded ? "sr-only" : undefined}>Customise</span>
              <ChangedCount count={changed} testId="customise-count" />
            </Button>
            {expanded ? (
              <div className="ms-auto flex items-center gap-2 max-sm:order-1">
                {actions}
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  render={<Link href={expanded.closeHref} data-testid="close-expanded" />}
                >
                  <CloseIcon className="size-3.5" />
                  Close
                </Button>
              </div>
            ) : (
              actions
            )}
          </div>
          <div
            data-testid="preview-layout"
            className={`relative grid ${expanded ? "min-h-0 flex-1 grid-rows-1" : "sm:h-140"} ${
              codeTab
                ? "sm:grid-rows-1"
                : railOpen
                  ? "sm:grid-cols-[minmax(0,1fr)_17rem]"
                  : expanded
                    ? "sm:grid-cols-[minmax(0,1fr)]"
                    : "sm:grid-cols-[minmax(0,1fr)_2.5rem]"
            }`}
          >
            <div
              ref={previewArea}
              className="flex min-h-0 min-w-0 flex-col"
              // With the sheet open the stage and its caption fill the gap between header and sheet.
              style={
                phoneSheet && halfSheet !== undefined
                  ? {
                      height: `max(${minStageHeight}px, calc(100dvh - ${above + halfSheet}px))`,
                    }
                  : undefined
              }
            >
              <TabsPanel value="preview" className="flex min-h-0 flex-1 flex-col">
                {stage({ fill: phoneSheet || fillsWindow })}
              </TabsPanel>
              <TabsPanel value="code" className="flex min-h-0 flex-1 flex-col">
                {code}
              </TabsPanel>
            </div>
            {codeTab || !wide ? null : (
              <div
                id={railId}
                data-testid="customise-rail"
                data-rail={railOpen ? "open" : "closed"}
                className={`flex min-h-0 min-w-0 flex-col max-sm:hidden ${
                  fillsWindow && !railOpen ? "absolute end-0 top-1/2 z-40 -translate-y-1/2" : ""
                }`}
              >
                {railOpen ? null : (
                  // Folded, the rail is a strip at the right edge holding the button that opens
                  // it; on an expanded page the button alone floats at the edge of the stage.
                  <div
                    className={
                      fillsWindow
                        ? "hidden sm:flex"
                        : "hidden flex-1 justify-center border-border border-s py-2 sm:flex"
                    }
                  >
                    <Button
                      variant={fillsWindow ? "outline" : "ghost"}
                      size="icon"
                      aria-label="Show customise panel"
                      aria-expanded={false}
                      aria-controls={railId}
                      onClick={() => onRailOpenChange(true)}
                      className={fillsWindow ? "me-2 size-9" : "size-8"}
                    >
                      <PanelRightIcon className="size-4" />
                    </Button>
                  </div>
                )}
                {rail}
              </div>
            )}
          </div>
        </Tabs>
        <p className="sr-only" aria-live="polite" data-testid="preview-announcement">
          {announcement}
        </p>
      </section>
      {phoneCustomise}
    </>
  );
}
