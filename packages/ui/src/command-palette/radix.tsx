"use client";

import { Dialog } from "radix-ui";
import { type ReactNode, type RefObject, useId, useRef } from "react";
import {
  type Command,
  type CommandGroupProps,
  type CommandItemProps,
  type CommandPaletteProps,
  commandPaletteStyles,
  emptyText,
  resultCount,
  shortcutKeys,
  useCommandSearch,
  useListHeight,
  useOpenShortcut,
  useOpenState,
} from "./styles";

const styles = commandPaletteStyles();

/**
 * Search and run anything from the keyboard. Cmd/Ctrl + K opens it with focus in the search
 * field; Up and Down move, Enter runs the highlighted command and closes it, Esc closes it.
 */
export function CommandPalette({
  open,
  defaultOpen = false,
  onOpenChange,
  placeholder = "Search pages and actions",
  emptyMessage = 'No results for "{query}"',
  emptyHint = "Try a page name or an action.",
  variant = "dialog",
  shortcut = true,
  defaultQuery,
  "aria-label": ariaLabel = "Search commands",
  className,
  children,
}: CommandPaletteProps) {
  const [isOpen, setOpen] = useOpenState(open, defaultOpen, onOpenChange);
  const inputRef = useRef<HTMLInputElement>(null);
  useOpenShortcut(shortcut && variant === "dialog", () => setOpen(!isOpen));

  const panel = (onDone: () => void) => (
    <CommandPanel
      inputRef={inputRef}
      placeholder={placeholder}
      emptyMessage={emptyMessage}
      emptyHint={emptyHint}
      defaultQuery={defaultQuery}
      ariaLabel={ariaLabel}
      className={className}
      onDone={onDone}
    >
      {children}
    </CommandPanel>
  );

  if (variant === "inline") return panel(() => {});
  return (
    <Dialog.Root open={isOpen} onOpenChange={(next) => setOpen(next)}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.backdrop()} />
        <Dialog.Content
          data-slot="command-palette-dialog"
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            inputRef.current?.focus();
          }}
          className={styles.popup()}
        >
          <Dialog.Title className="sr-only">Command palette</Dialog.Title>
          {panel(() => setOpen(false))}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Commands under a heading, such as "Pages" or "Actions". */
export function CommandGroup(_props: CommandGroupProps): ReactNode {
  // The palette reads groups from its children and renders them itself.
  return null;
}

/** One command: a label with an optional icon and shortcut, and what it does in `onSelect`. */
export function CommandItem(_props: CommandItemProps): ReactNode {
  // The palette reads commands from its children and renders them itself.
  return null;
}

function CommandPanel({
  inputRef,
  placeholder,
  emptyMessage,
  emptyHint,
  defaultQuery,
  ariaLabel,
  className,
  onDone,
  children,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  placeholder: string;
  emptyMessage: ReactNode;
  emptyHint: ReactNode;
  defaultQuery?: string;
  ariaLabel: string;
  className?: string;
  onDone: () => void;
  children: ReactNode;
}) {
  const id = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const run = (command: Command) => {
    command.onSelect?.();
    onDone();
  };
  const search = useCommandSearch({ children, defaultQuery, onRun: run });
  const optionId = (index: number) => `${id}-option-${index}`;
  const activeId = search.highlighted >= 0 ? optionId(search.highlighted) : undefined;
  useListHeight(listRef, search.count, activeId);

  return (
    <div data-slot="command-palette" className={styles.panel({ className })}>
      <div className={styles.inputRow()}>
        <SearchIcon />
        <input
          ref={inputRef}
          role="combobox"
          aria-label={ariaLabel}
          aria-expanded="true"
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          value={search.query}
          onChange={search.onChange}
          onKeyDown={search.onKeyDown}
          className={styles.input()}
        />
      </div>
      <div role="status" className={styles.status()}>
        {resultCount(search.count, search.query)}
      </div>
      <div
        ref={listRef}
        id={`${id}-list`}
        role="listbox"
        aria-label="Commands"
        data-slot="command-palette-list"
        className={styles.list()}
      >
        {search.results.map((section, s) => (
          // biome-ignore lint/a11y/useSemanticElements: a group of options inside a listbox, not a form fieldset.
          <div
            key={section.heading ?? `section-${s}`}
            role="group"
            aria-labelledby={section.heading ? `${id}-heading-${s}` : undefined}
            className={styles.group()}
          >
            {section.heading ? (
              <div id={`${id}-heading-${s}`} role="presentation" className={styles.heading()}>
                {section.heading}
              </div>
            ) : null}
            {section.commands.map((command) => {
              const index = search.indexOf(command);
              return (
                // biome-ignore lint/a11y/useFocusableInteractive lint/a11y/useKeyWithClickEvents: focus stays in the search field, which moves through the options with aria-activedescendant and runs them with Enter.
                <div
                  key={command.key}
                  id={optionId(index)}
                  role="option"
                  aria-selected={index === search.highlighted}
                  aria-disabled={command.disabled || undefined}
                  data-slot="command-palette-item"
                  className={styles.item()}
                  // Keeps focus in the search field while the pointer picks a command.
                  onMouseDown={(event) => event.preventDefault()}
                  onPointerMove={() => {
                    if (!command.disabled && index !== search.highlighted) {
                      search.setHighlighted(index);
                    }
                  }}
                  onClick={() => {
                    if (!command.disabled) run(command);
                  }}
                >
                  {command.icon}
                  <span className={styles.itemLabel()}>{command.children}</span>
                  {command.shortcut ? (
                    <span aria-hidden="true" className={styles.shortcut()}>
                      {shortcutKeys(command.shortcut).map((key, k) => (
                        <kbd key={k} className={styles.key()}>
                          {key}
                        </kbd>
                      ))}
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {search.count === 0 ? (
        <div data-slot="command-palette-empty" className={styles.empty()}>
          <p className={styles.emptyTitle()}>{emptyText(emptyMessage, search.query)}</p>
          {emptyHint ? <p className={styles.emptyHint()}>{emptyHint}</p> : null}
        </div>
      ) : null}
      <div data-slot="command-palette-footer" className={styles.footer()}>
        <span className={styles.hint()}>↑↓ move</span>
        <span className={styles.hint()}>↵ open</span>
        <span className={styles.hint()}>esc close</span>
      </div>
    </div>
  );
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}
