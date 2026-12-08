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
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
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
  /** The item picked up with a click, waiting for a click on the place it goes. */
  pickedId: string | null;
  pick: (id: string) => void;
  /** Motion is reduced here, so items move without a transition. */
  reducedMotion: boolean;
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

/**
 * Whether motion is reduced here: the system setting, or data-reduced-motion on an ancestor
 * ("always" reduces motion whatever the system says, "never" ignores the system setting, and
 * "always" wins).
 */
function useReducedMotion(element: RefObject<HTMLElement | null>): boolean {
  const system = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false,
    () => false,
  );
  const [setting, setSetting] = useState<"always" | "never" | null>(null);
  useEffect(() => {
    const node = element.current;
    if (node?.closest('[data-reduced-motion="always"]')) setSetting("always");
    else if (node?.closest('[data-reduced-motion="never"]')) setSetting("never");
    else setSetting(null);
  }, [element]);
  return setting === "always" || (setting !== "never" && system);
}

export function GripIcon() {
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
 * arrow keys move it, Space drops it and Escape puts it back. Without dragging, a click picks an
 * item up and a click on another item puts it in that item's place (a second click on the same
 * item, or Escape, puts it back). Every step is announced.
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
  const [pickedId, setPickedId] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion(root);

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

  const pick = (id: string) => {
    if (pickedId === null || !ids.includes(pickedId)) {
      setPickedId(id);
      setStatus(announce.pickedUpByClick(labelOf(id)));
      return;
    }
    const from = ids.indexOf(pickedId);
    const to = ids.indexOf(id);
    setPickedId(null);
    if (from === to) {
      setStatus(announce.cancelled(labelOf(pickedId), from + 1, ids.length));
      return;
    }
    onReorder(moveId(ids, from, to));
    setStatus(announce.moved(labelOf(pickedId), to + 1, ids.length));
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Escape" || pickedId === null) return;
    event.preventDefault();
    setPickedId(null);
    setStatus(announce.cancelled(labelOf(pickedId), positionOf(pickedId), ids.length));
  };

  const context: SortableContextValue = {
    handle,
    keyboardId,
    pickedId,
    pick,
    reducedMotion,
    styles,
    register,
  };

  const onDragStart = ({ active }: DragStartEvent) => {
    setPickedId(null);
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
      {/* Escape here only puts back an item picked up with a click. */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the items inside are the controls */}
      <div
        ref={root}
        data-slot="sortable"
        className={styles.root({ className })}
        onKeyDown={onKeyDown}
      >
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
  const { register, styles, handle, keyboardId, pickedId, pick, reducedMotion } = list;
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
  const picked = pickedId === id;
  // A click from a pointer picks up or places; Space and Enter belong to the keyboard drag, and
  // the click that ends a pointer drag never reaches here.
  const onClick = (event: MouseEvent) => {
    if (event.detail === 0) return;
    pick(id);
  };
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
      data-picked={picked ? "" : undefined}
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
            aria-pressed={picked ? true : undefined}
            onClick={onClick}
            className={styles.handle()}
          >
            <span className={styles.grip()}>
              <GripIcon />
            </span>
          </button>
          <div className={styles.content()}>{children}</div>
        </div>
      ) : (
        // The keyboard sensor's listeners give the item its keys: Space and Enter pick it up.
        // biome-ignore lint/a11y/useKeyWithClickEvents: the listeners spread below handle the keys
        // biome-ignore lint/a11y/useSemanticElements: the item holds rich content a button can't
        <div
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          role="button"
          tabIndex={0}
          aria-pressed={picked ? true : undefined}
          onClick={onClick}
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
