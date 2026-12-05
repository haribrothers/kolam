"use client";

import {
  Children,
  createContext,
  isValidElement,
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  initialSizes,
  type PanelLimits,
  type ResizableHandleProps,
  type ResizablePanelProps,
  type ResizableProps,
  resizableStyles,
  resize,
  storageKey,
} from "./styles";

const styles = resizableStyles();

/** Arrow keys move a handle by this many pixels. */
const KEYBOARD_STEP = 10;

interface GroupContextValue {
  direction: "horizontal" | "vertical";
  sizes: number[];
  panels: PanelLimits[];
  panelIds: string[];
  groupSize: () => number;
  rtl: () => boolean;
  setSizes: (sizes: number[], save: boolean) => void;
  toggleCollapse: (handle: number) => void;
}

const GroupContext = createContext<GroupContextValue | null>(null);
/** The panel's position among the group's panels. */
const PanelIndexContext = createContext(0);
/** For a handle, the index of the panel before it. */
const HandleIndexContext = createContext(0);

function useGroup(part: string): GroupContextValue {
  const group = useContext(GroupContext);
  if (!group) throw new Error(`${part} must be inside a Resizable.`);
  return group;
}

function limitsOf(props: ResizablePanelProps): PanelLimits {
  return {
    defaultSize: props.defaultSize,
    minSize: props.minSize ?? 0,
    maxSize: props.maxSize ?? 100,
    collapsible: props.collapsible ?? false,
    collapsedSize: props.collapsedSize ?? 0,
  };
}

function readSaved(autoSaveId: string | undefined, count: number): number[] | undefined {
  if (!autoSaveId) return undefined;
  try {
    const saved = JSON.parse(window.localStorage.getItem(storageKey(autoSaveId)) ?? "null");
    if (
      Array.isArray(saved) &&
      saved.length === count &&
      saved.every((size) => typeof size === "number" && Number.isFinite(size))
    ) {
      return saved;
    }
  } catch {
    // Storage can be unavailable or hold something else; the default sizes stand.
  }
  return undefined;
}

/**
 * Panels with a handle between each pair that people drag, or move with the arrow keys, to
 * resize. Sizes are percentages of the group.
 */
export function Resizable({ direction, autoSaveId, className, children }: ResizableProps) {
  const groupRef = useRef<HTMLDivElement>(null);
  const items = Children.toArray(children).filter(isValidElement);
  const panelProps = items
    .filter((child) => child.type === ResizablePanel)
    .map((child) => child.props as ResizablePanelProps);
  const panelsKey = JSON.stringify(panelProps.map(limitsOf));
  const panels = useMemo(() => JSON.parse(panelsKey) as PanelLimits[], [panelsKey]);
  const generatedId = useId();
  const panelIds = panelProps.map((props, index) => props.id ?? `${generatedId}-panel-${index}`);

  const [sizes, setSizesState] = useState(() => initialSizes(panels));
  const restore = useRef<Record<number, number>>({});

  // Saved sizes load before the first paint, so a reload shows them without a jump.
  useLayoutEffect(() => {
    const saved = readSaved(autoSaveId, panels.length);
    setSizesState(saved ?? initialSizes(panels));
  }, [autoSaveId, panels]);

  const setSizes = useCallback(
    (next: number[], save: boolean) => {
      setSizesState(next);
      if (save && autoSaveId) {
        try {
          window.localStorage.setItem(storageKey(autoSaveId), JSON.stringify(next));
        } catch {
          // Saving is best effort.
        }
      }
    },
    [autoSaveId],
  );

  const toggleCollapse = useCallback(
    (handle: number) => {
      setSizesState((current) => {
        const target = panels[handle]?.collapsible
          ? handle
          : panels[handle + 1]?.collapsible
            ? handle + 1
            : -1;
        const panel = panels[target];
        const size = current[target];
        if (!panel || size === undefined) return current;
        const other = target === handle ? handle + 1 : handle;
        const otherSize = current[other] ?? 0;
        const total = size + otherSize;
        const collapsed = size <= panel.collapsedSize;
        const nextSize = collapsed
          ? Math.min(
              restore.current[target] ?? panel.defaultSize ?? panel.minSize,
              total - (panels[other]?.minSize ?? 0),
            )
          : panel.collapsedSize;
        if (!collapsed) restore.current[target] = size;
        const next = [...current];
        next[target] = nextSize;
        next[other] = total - nextSize;
        if (autoSaveId) {
          try {
            window.localStorage.setItem(storageKey(autoSaveId), JSON.stringify(next));
          } catch {
            // Saving is best effort.
          }
        }
        return next;
      });
    },
    [panels, autoSaveId],
  );

  const context: GroupContextValue = {
    direction,
    sizes,
    panels,
    panelIds,
    groupSize: () => {
      const rect = groupRef.current?.getBoundingClientRect();
      return (direction === "horizontal" ? rect?.width : rect?.height) || 1;
    },
    rtl: () =>
      direction === "horizontal" &&
      groupRef.current !== null &&
      getComputedStyle(groupRef.current).direction === "rtl",
    setSizes,
    toggleCollapse,
  };

  let panelIndex = 0;
  const laidOut = items.map((child) => {
    if (child.type === ResizablePanel) {
      const index = panelIndex++;
      return (
        <PanelIndexContext key={child.key} value={index}>
          {child}
        </PanelIndexContext>
      );
    }
    if (child.type === ResizableHandle) {
      return (
        <HandleIndexContext key={child.key} value={Math.max(0, panelIndex - 1)}>
          {child}
        </HandleIndexContext>
      );
    }
    return child;
  });

  return (
    <GroupContext value={context}>
      <div
        ref={groupRef}
        data-slot="resizable"
        data-direction={direction}
        className={styles.group({ className })}
      >
        {laidOut}
      </div>
    </GroupContext>
  );
}

/** One panel of a group. */
export function ResizablePanel({ className, children }: ResizablePanelProps) {
  const group = useGroup("ResizablePanel");
  const index = useContext(PanelIndexContext);
  const size = group.sizes[index] ?? 0;
  const panel = group.panels[index];
  const collapsed = panel?.collapsible === true && size <= panel.collapsedSize;
  return (
    <div
      id={group.panelIds[index]}
      data-slot="resizable-panel"
      data-collapsed={collapsed ? "" : undefined}
      data-size={size.toFixed(1)}
      style={{ flex: `${size} 1 0px` }}
      className={styles.panel({ className })}
    >
      {children}
    </div>
  );
}

/**
 * The handle between two panels. Drag it, or focus it and use the arrow keys (10 px a press,
 * following the reading direction); Enter collapses a collapsible panel and restores it, and so
 * does a double click.
 */
export function ResizableHandle({
  "aria-label": ariaLabel = "Resize",
  className,
  ...data
}: ResizableHandleProps) {
  const group = useGroup("ResizableHandle");
  const before = useContext(HandleIndexContext);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ start: number; sizes: number[] } | null>(null);
  const horizontal = group.direction === "horizontal";
  const panel = group.panels[before];

  const moveBy = (pixels: number, from: number[], save: boolean) => {
    const percent = (pixels / group.groupSize()) * 100;
    group.setSizes(resize(from, group.panels, before, percent), save);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const rtl = group.rtl();
    const keys: Record<string, number> = horizontal
      ? {
          ArrowLeft: rtl ? KEYBOARD_STEP : -KEYBOARD_STEP,
          ArrowRight: rtl ? -KEYBOARD_STEP : KEYBOARD_STEP,
        }
      : { ArrowUp: -KEYBOARD_STEP, ArrowDown: KEYBOARD_STEP };
    const step = keys[event.key];
    if (step !== undefined) {
      event.preventDefault();
      moveBy(step, group.sizes, true);
    } else if (event.key === "Enter") {
      event.preventDefault();
      group.toggleCollapse(before);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      const target = event.key === "Home" ? (panel?.minSize ?? 0) : (panel?.maxSize ?? 100);
      const percent = target - (group.sizes[before] ?? 0);
      group.setSizes(resize(group.sizes, group.panels, before, percent), true);
    }
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    event.currentTarget.focus();
    drag.current = { start: horizontal ? event.clientX : event.clientY, sizes: group.sizes };
    setDragging(true);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const moved = (horizontal ? event.clientX : event.clientY) - drag.current.start;
    moveBy(group.rtl() ? -moved : moved, drag.current.sizes, false);
  };
  // Without dragging, a double click collapses or restores a collapsible panel, and otherwise
  // puts the panels back to their default sizes.
  const onDoubleClick = () => {
    const collapsible = group.panels[before]?.collapsible || group.panels[before + 1]?.collapsible;
    if (collapsible) group.toggleCollapse(before);
    else group.setSizes(initialSizes(group.panels), true);
  };
  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    drag.current = null;
    setDragging(false);
    group.setSizes(group.sizes, true);
  };

  return (
    // biome-ignore lint/a11y/useSemanticElements: a focusable window splitter has no native element
    <div
      {...data}
      role="separator"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-orientation={horizontal ? "vertical" : "horizontal"}
      aria-controls={group.panelIds[before]}
      aria-valuenow={Math.round(group.sizes[before] ?? 0)}
      aria-valuemin={panel?.collapsible ? panel.collapsedSize : (panel?.minSize ?? 0)}
      aria-valuemax={panel?.maxSize ?? 100}
      data-slot="resizable-handle"
      data-direction={group.direction}
      data-dragging={dragging ? "" : undefined}
      onKeyDown={onKeyDown}
      onDoubleClick={onDoubleClick}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      className={styles.handle({ className })}
    >
      <span aria-hidden="true" className={styles.grip()} />
    </div>
  );
}
