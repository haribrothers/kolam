"use client";

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  type UniqueIdentifier,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  horizontalListSortingStrategy,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  announce,
  moveId,
  type SortableItemProps,
  type SortableProps,
  sortableStyles,
} from "./styles";

interface Registered {
  label: string;
  children: ReactNode;
}

interface SortableContextValue {
  handle: boolean;
  /** The item a keyboard is moving, which moves itself instead of showing a placeholder. */
  keyboardId: string | null;
  register: (id: string, item: Registered) => () => void;
  styles: ReturnType<typeof sortableStyles>;
}

const ItemsContext = createContext<SortableContextValue | null>(null);

const strategies = {
  vertical: verticalListSortingStrategy,
  horizontal: horizontalListSortingStrategy,
  grid: rectSortingStrategy,
};

// dnd-kit's own live region stays silent: the list announces through its visible status line.
const silent = {
  onDragStart: () => undefined,
  onDragOver: () => undefined,
  onDragEnd: () => undefined,
  onDragCancel: () => undefined,
};

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  query?.addEventListener("change", onChange);
  return () => query?.removeEventListener("change", onChange);
}

function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false,
    () => false,
  );
}

function GripIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="9" cy="6" r="1.5" />
      <circle cx="15" cy="6" r="1.5" />
      <circle cx="9" cy="12" r="1.5" />
      <circle cx="15" cy="12" r="1.5" />
      <circle cx="9" cy="18" r="1.5" />
      <circle cx="15" cy="18" r="1.5" />
    </svg>
  );
}

/**
 * A list people reorder by dragging or with the keyboard: Space picks up the focused item, the
 * arrow keys move it, Space drops it and Escape puts it back. Every step is announced.
 */
export function Sortable({
  items,
  onReorder,
  orientation = "vertical",
  handle = false,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  className,
  children,
}: SortableProps) {
  const ids = items.map((item) => item.id);
  const styles = sortableStyles({ orientation });
  const registry = useRef(new Map<string, Registered>());
  const [activeId, setActiveId] = useState<string | null>(null);
  // Set as a sensor activates, before the drag starts: a keyboard drag moves the item itself, so
  // the lifted copy that follows a pointer is left out.
  const [keyboardDrag, setKeyboardDrag] = useState(false);
  const lastOver = useRef<string | null>(null);
  const [status, setStatus] = useState("");
  const reducedMotion = useReducedMotion();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 4 },
      onActivation: () => setKeyboardDrag(false),
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      onActivation: () => setKeyboardDrag(true),
      keyboardCodes: { start: ["Space", "Enter"], cancel: ["Escape"], end: ["Space", "Enter"] },
    }),
  );

  const labelOf = (id: UniqueIdentifier) => registry.current.get(String(id))?.label ?? String(id);
  const positionOf = (id: UniqueIdentifier) => ids.indexOf(String(id)) + 1;

  const register = useCallback((id: string, item: Registered) => {
    registry.current.set(id, item);
    return () => {
      if (registry.current.get(id) === item) registry.current.delete(id);
    };
  }, []);
  const keyboardId = keyboardDrag ? activeId : null;
  const context: SortableContextValue = { handle, keyboardId, styles, register };

  const onDragStart = ({ active }: DragStartEvent) => {
    setActiveId(String(active.id));
    lastOver.current = String(active.id);
    setStatus(announce.pickedUp(labelOf(active.id)));
  };
  // Each new position is announced; hovering where it already is says nothing new.
  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over || String(over.id) === lastOver.current) return;
    lastOver.current = String(over.id);
    setStatus(announce.over(labelOf(active.id), positionOf(over.id), ids.length));
  };
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null);
    const from = ids.indexOf(String(active.id));
    const to = over ? ids.indexOf(String(over.id)) : from;
    if (from >= 0 && to >= 0 && from !== to) onReorder(moveId(ids, from, to));
    setStatus(announce.moved(labelOf(active.id), (to >= 0 ? to : from) + 1, ids.length));
  };
  const onDragCancel = ({ active }: { active: { id: UniqueIdentifier } }) => {
    setActiveId(null);
    setStatus(announce.cancelled(labelOf(active.id), positionOf(active.id), ids.length));
  };

  const active = activeId === null ? undefined : registry.current.get(activeId);

  return (
    <ItemsContext value={context}>
      <div data-slot="sortable" className={styles.root({ className })}>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={onDragStart}
          onDragOver={onDragOver}
          onDragEnd={onDragEnd}
          onDragCancel={onDragCancel}
          accessibility={{
            announcements: silent,
            screenReaderInstructions: { draggable: announce.instructions },
          }}
        >
          <SortableContext items={ids} strategy={strategies[orientation]}>
            <ul
              aria-label={ariaLabel}
              aria-labelledby={ariaLabelledBy}
              data-orientation={orientation}
              className={styles.list()}
            >
              {children}
            </ul>
          </SortableContext>
          {keyboardDrag ? null : (
            <DragOverlay dropAnimation={reducedMotion ? null : undefined}>
              {active ? (
                <div aria-hidden="true" className={styles.box({ class: styles.overlay() })}>
                  <span className={styles.grip()}>
                    <GripIcon />
                  </span>
                  <span className={styles.content()}>{active.children}</span>
                </div>
              ) : null}
            </DragOverlay>
          )}
        </DndContext>
        <p
          role="status"
          aria-live="assertive"
          aria-atomic="true"
          data-slot="sortable-status"
          className={styles.status()}
        >
          {status}
        </p>
      </div>
    </ItemsContext>
  );
}

/** One item of a sortable list. */
export function SortableItem({ id, label, className, children }: SortableItemProps) {
  const list = useContext(ItemsContext);
  if (!list) throw new Error("SortableItem must be inside a Sortable.");
  const name = label ?? (typeof children === "string" ? children : id);
  const { register, styles, handle, keyboardId } = list;
  const reducedMotion = useReducedMotion();
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  useEffect(() => register(id, { label: name, children }), [register, id, name, children]);

  const keyboard = keyboardId === id;
  const style = {
    transform: transform
      ? `translate3d(${Math.round(transform.x)}px, ${Math.round(transform.y)}px, 0)`
      : undefined,
    transition: reducedMotion ? undefined : transition,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      data-slot="sortable-item"
      data-placeholder={isDragging && !keyboard ? "" : undefined}
      data-keyboard={keyboard ? "" : undefined}
      className={styles.item({ class: ["group/item", keyboard ? "z-1" : undefined] })}
    >
      {handle ? (
        <div className={styles.box({ className })}>
          <button
            ref={setActivatorNodeRef}
            type="button"
            {...attributes}
            {...listeners}
            aria-label={`Move ${name}`}
            className={styles.handle()}
          >
            <span className={styles.grip()}>
              <GripIcon />
            </span>
          </button>
          <div className={styles.content()}>{children}</div>
        </div>
      ) : (
        <div
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          className={styles.box({ class: [styles.whole(), className] })}
        >
          <span className={styles.grip()}>
            <GripIcon />
          </span>
          <span className={styles.content()}>{children}</span>
        </div>
      )}
    </li>
  );
}
