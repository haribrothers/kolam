import {
  type ChangeEvent,
  Children,
  Fragment,
  isValidElement,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { tv } from "tailwind-variants";
import { overlayRadius, overlaySurface } from "../../system/control";

export const commandPaletteStyles = tv({
  slots: {
    // The dialog's window, 560 px wide and near the top of the screen so results have room to grow
    // downwards. The panel inside draws the surface, so the window itself stays bare.
    popup:
      "top-[15vh]! max-w-140! translate-y-0! gap-0! border-0! bg-transparent! p-0! shadow-none! backdrop-filter-none!",
    panel: [
      "flex w-full max-w-140 flex-col overflow-hidden text-foreground text-sm",
      overlayRadius,
      overlaySurface,
    ],
    inputRow:
      "flex h-12 shrink-0 items-center gap-2 border-border border-b px-3 text-muted-foreground [&_svg]:size-icon-md [&_svg]:shrink-0",
    input:
      "h-full min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-placeholder sm:text-sm",
    // At most eight items show; the rest scroll. The palette measures the exact height.
    list: "relative max-h-80 overflow-y-auto overscroll-contain p-1 outline-none empty:hidden",
    group: "flex flex-col",
    heading: "flex h-7 items-center px-2 text-muted-foreground text-xs",
    item: [
      "flex h-9 cursor-pointer select-none items-center gap-2 rounded-badge px-2 text-foreground",
      "aria-selected:bg-hover aria-disabled:cursor-default aria-disabled:text-faint-foreground",
      "[&_svg]:size-icon-md [&_svg]:shrink-0 [&_svg]:text-muted-foreground",
      "max-sm:min-h-touch-min",
    ],
    itemLabel: "min-w-0 flex-1 truncate",
    shortcut: "ms-auto flex shrink-0 items-center",
    empty: "flex flex-col items-center gap-1 px-4 py-8 text-center",
    emptyTitle: "font-medium text-foreground",
    emptyHint: "text-muted-foreground text-xs",
    footer:
      "flex shrink-0 items-center gap-4 border-border border-t px-3 py-2 text-muted-foreground text-xs",
    hint: "flex items-center gap-1",
    status: "sr-only",
  },
});

export interface CommandPaletteProps {
  /** Open or closed, when you control it. The dialog variant only. */
  open?: boolean;
  /** Open at first, when the palette keeps its own state. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Shown in the empty search field. */
  placeholder?: string;
  /** Shown when nothing matches. In a string, `{query}` becomes the typed text. */
  emptyMessage?: ReactNode;
  /** The second, quieter line under the empty message. */
  emptyHint?: ReactNode;
  /** "dialog" floats over the page and opens with Cmd/Ctrl + K; "inline" sits in the page. */
  variant?: "dialog" | "inline";
  /** Cmd/Ctrl + K opens and closes the dialog. Default true. */
  shortcut?: boolean;
  /** Text in the search field at first. */
  defaultQuery?: string;
  /** Names the search field; default "Search commands". */
  "aria-label"?: string;
  className?: string;
  /** CommandGroup and CommandItem elements, directly or inside fragments. */
  children?: ReactNode;
}

export interface CommandGroupProps {
  /** The group's heading, such as "Pages" or "Actions". */
  heading: string;
  /** CommandItem elements, directly or inside fragments. */
  children?: ReactNode;
}

export interface CommandItemProps {
  /** The text the search matches. Defaults to the label's text. */
  value?: string;
  /** More words the search matches, such as "dark" and "light" for "Toggle theme". */
  keywords?: string[];
  icon?: ReactNode;
  /** The command's own shortcut, shown at the end: "⌘⇧L" (one key per character) or a list. */
  shortcut?: string | string[];
  /** Runs the command. The palette then closes. */
  onSelect?: () => void;
  disabled?: boolean;
  /** The label. */
  children: ReactNode;
}

/** One command as the palette lists it. */
export interface Command extends CommandItemProps {
  key: string;
  text: string;
}

export interface CommandSection {
  heading?: string;
  commands: Command[];
}

/** The plain text inside a label, for searching. */
function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement(node)) return textOf((node.props as { children?: ReactNode }).children);
  return "";
}

/**
 * Reads groups and commands out of the palette's children: a CommandGroup has a heading, anything
 * else is a command. Fragments are looked through, so don't wrap items in another component.
 */
export function collectCommands(children: ReactNode): CommandSection[] {
  const sections: CommandSection[] = [];
  let loose: CommandSection | undefined;
  let count = 0;
  const visit = (node: ReactNode, into?: CommandSection) => {
    Children.forEach(node, (child) => {
      if (!isValidElement(child)) return;
      const props = child.props as Partial<CommandGroupProps> & Partial<CommandItemProps>;
      if (child.type === Fragment) {
        visit(props.children, into);
        return;
      }
      if (props.heading !== undefined && !into) {
        const section: CommandSection = { heading: props.heading, commands: [] };
        sections.push(section);
        visit(props.children, section);
        return;
      }
      const target =
        into ??
        loose ??
        (() => {
          loose = { commands: [] };
          sections.push(loose);
          return loose;
        })();
      const item = props as CommandItemProps;
      target.commands.push({
        ...item,
        key: `${child.key ?? ""}:${count++}`,
        text: item.value ?? textOf(item.children),
      });
    });
  };
  visit(children);
  return sections;
}

/** A case-insensitive "contains" over the label and the keywords. */
export function matchesQuery(command: Pick<Command, "text" | "keywords">, query: string): boolean {
  const q = query.trim().toLocaleLowerCase();
  if (q === "") return true;
  return [command.text, ...(command.keywords ?? [])].some((word) =>
    word.toLocaleLowerCase().includes(q),
  );
}

/** "3 results", for screen readers, once something is typed. */
export function resultCount(count: number, query: string): string {
  if (query.trim() === "") return "";
  if (count === 0) return "No results";
  return count === 1 ? "1 result" : `${count} results`;
}

/** The keys of a shortcut, one per character of a string. */
export function shortcutKeys(shortcut: string | string[]): string[] {
  return Array.isArray(shortcut) ? shortcut : Array.from(shortcut);
}

/** The empty message with the typed text in place of `{query}`. */
export function emptyText(message: ReactNode, query: string): ReactNode {
  return typeof message === "string" ? message.replaceAll("{query}", query.trim()) : message;
}

/** How many results show before the list scrolls. */
export const visibleResults = 8;

/**
 * The search, the filtered results, the highlighted command and the keyboard of one open palette.
 * Typing highlights the first match; Up and Down move; Enter runs the highlighted command.
 */
export function useCommandSearch({
  children,
  defaultQuery = "",
  onRun,
}: {
  children: ReactNode;
  defaultQuery?: string;
  onRun: (command: Command) => void;
}) {
  const [query, setQuery] = useState(defaultQuery);
  const sections = useMemo(() => collectCommands(children), [children]);
  const results = useMemo(
    () =>
      sections
        .map((section) => ({
          ...section,
          commands: section.commands.filter((command) => matchesQuery(command, query)),
        }))
        .filter((section) => section.commands.length > 0),
    [sections, query],
  );
  const flat = useMemo(() => results.flatMap((section) => section.commands), [results]);
  const firstEnabled = flat.findIndex((command) => !command.disabled);
  const [highlighted, setHighlighted] = useState(defaultQuery.trim() ? firstEnabled : -1);

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value;
    setQuery(next);
    const nextFlat = sections.flatMap((section) =>
      section.commands.filter((command) => matchesQuery(command, next)),
    );
    setHighlighted(next.trim() ? nextFlat.findIndex((command) => !command.disabled) : -1);
  };

  const step = (from: number, by: 1 | -1) => {
    for (let i = from + by; i >= 0 && i < flat.length; i += by) {
      if (!flat[i]?.disabled) return i;
    }
    return from;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlighted((current) => step(current, 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlighted((current) => (current < 0 ? step(flat.length, -1) : step(current, -1)));
    } else if (event.key === "Enter") {
      const command = flat[highlighted];
      if (command && !command.disabled) {
        event.preventDefault();
        onRun(command);
      }
    }
  };

  return {
    query,
    results,
    count: flat.length,
    highlighted,
    setHighlighted,
    indexOf: (command: Command) => flat.indexOf(command),
    onChange,
    onKeyDown,
  };
}

/**
 * Keeps the list at most eight results tall, measured from the eighth result so headings in
 * between don't change the count, and scrolls the highlighted result into view.
 */
export function useListHeight(
  list: RefObject<HTMLElement | null>,
  count: number,
  highlightedId: string | undefined,
) {
  useLayoutEffect(() => {
    const element = list.current;
    if (!element) return;
    const options = element.querySelectorAll<HTMLElement>("[role=option]");
    const last = options[visibleResults - 1];
    if (options.length <= visibleResults || !last) {
      element.style.maxHeight = "";
      return;
    }
    const padding = Number.parseFloat(getComputedStyle(element).paddingBottom) || 0;
    element.style.maxHeight = `${last.offsetTop + last.offsetHeight + padding}px`;
  }, [list, count]);

  // The highlighted result is kept in view by scrolling the list alone, so an inline palette
  // further down a page never moves the page.
  useEffect(() => {
    const element = list.current;
    const option = highlightedId ? document.getElementById(highlightedId) : null;
    if (!element || !option || !element.contains(option)) return;
    const box = element.getBoundingClientRect();
    const rect = option.getBoundingClientRect();
    if (rect.top < box.top) element.scrollTop -= box.top - rect.top;
    else if (rect.bottom > box.bottom) element.scrollTop += rect.bottom - box.bottom;
  }, [list, highlightedId]);
}

/** Cmd/Ctrl + K anywhere on the page calls `toggle`. */
export function useOpenShortcut(enabled: boolean, toggle: () => void) {
  const latest = useRef(toggle);
  latest.current = toggle;
  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return;
      if (event.altKey || event.shiftKey || event.defaultPrevented) return;
      event.preventDefault();
      latest.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled]);
}

/** Open state that works controlled or uncontrolled. */
export function useOpenState(
  open: boolean | undefined,
  defaultOpen: boolean,
  onOpenChange: ((open: boolean) => void) | undefined,
) {
  const [inner, setInner] = useState(defaultOpen);
  const current = open ?? inner;
  const setOpen = useCallback(
    (next: boolean) => {
      if (open === undefined) setInner(next);
      onOpenChange?.(next);
    },
    [open, onOpenChange],
  );
  return [current, setOpen] as const;
}
