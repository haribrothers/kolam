"use client";

import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { type ReactNode, useMemo, useState } from "react";
import { type ComboboxItem, type ComboboxProps, comboboxStyles } from "./styles";

/** An offer to add the typed text, listed after the matches. */
interface CreateItem extends ComboboxItem {
  create: string;
}

const createPrefix = "\u0000create:";

const containsIgnoringCase = (item: ComboboxItem, query: string) =>
  item.label.toLocaleLowerCase().includes(query.toLocaleLowerCase());

/**
 * A select you can type into to filter. Single or multiple (chips), and optionally creatable.
 * The number of matches is announced politely as the person types.
 */
export function Combobox({
  items,
  value,
  defaultValue,
  onValueChange,
  multiple = false,
  creatable = false,
  onCreate,
  emptyMessage = 'No results for "{query}"',
  filter = containsIgnoringCase,
  defaultInputValue = "",
  placeholder,
  size,
  invalid,
  disabled,
  required,
  name,
  form,
  id,
  open,
  defaultOpen,
  onOpenChange,
  container,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  ...data
}: ComboboxProps) {
  const [created, setCreated] = useState<ComboboxItem[]>([]);
  const [query, setQuery] = useState(defaultInputValue);
  const [uncontrolled, setUncontrolled] = useState<string[]>(() => toList(defaultValue));
  const selected = value === undefined ? uncontrolled : toList(value);

  const known = useMemo(() => {
    const all = [...items];
    for (const item of created) if (!all.some((i) => i.value === item.value)) all.push(item);
    return all;
  }, [items, created]);
  const byValue = useMemo(() => new Map(known.map((item) => [item.value, item])), [known]);
  const toItem = (v: string): ComboboxItem => byValue.get(v) ?? { value: v, label: v };

  const typed = query.trim();
  const offerCreate =
    creatable &&
    typed !== "" &&
    !known.some((item) => item.label.toLocaleLowerCase() === typed.toLocaleLowerCase());
  const createItem: CreateItem = {
    value: `${createPrefix}${typed}`,
    label: `Create "${typed}"`,
    create: typed,
  };
  const listItems: ComboboxItem[] = offerCreate ? [...known, createItem] : known;

  const commit = (next: string[]) => {
    if (value === undefined) setUncontrolled(next);
    onValueChange?.(multiple ? next : (next[0] ?? ""));
  };
  const handleChange = (next: ComboboxItem | ComboboxItem[] | null) => {
    const picked = next === null ? [] : Array.isArray(next) ? next : [next];
    const values = picked.map((item) => {
      if (!isCreate(item)) return item.value;
      const label = item.create;
      setCreated((list) => [...list, { value: label, label }]);
      onCreate?.(label);
      return label;
    });
    commit(values);
  };

  const singleSelected = selected[0] === undefined ? null : toItem(selected[0]);
  // While the input shows the chosen label, every item is listed, so nothing is highlighted.
  const highlight = !multiple && singleSelected?.label === query ? "" : typed;
  const message =
    typeof emptyMessage === "string" ? emptyMessage.replaceAll("{query}", typed) : emptyMessage;
  const styles = comboboxStyles({ size, multiple });
  const inputProps = {
    id,
    placeholder,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    "aria-describedby": ariaDescribedBy,
    "aria-invalid": invalid || undefined,
    ...data,
  };

  return (
    <div data-slot="combobox" className={styles.root({ className })}>
      <BaseCombobox.Root<ComboboxItem, boolean>
        items={listItems}
        multiple={multiple}
        value={multiple ? selected.map(toItem) : singleSelected}
        onValueChange={(next) => handleChange(next as ComboboxItem | ComboboxItem[] | null)}
        inputValue={query}
        onInputValueChange={setQuery}
        filter={(item, q) => isCreate(item) || filter(item, q)}
        itemToStringLabel={(item) => item.label}
        itemToStringValue={(item) => item.value}
        isItemEqualToValue={(a, b) => a.value === b.value}
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={(next) => onOpenChange?.(next)}
        disabled={disabled}
        required={required}
        name={name}
        form={form}
      >
        <BaseCombobox.InputGroup data-slot="combobox-group" className={styles.group()}>
          {multiple ? (
            <BaseCombobox.Chips className={styles.chips()}>
              {selected.map((v) => {
                const item = toItem(v);
                return (
                  <BaseCombobox.Chip
                    key={item.value}
                    className={styles.chip()}
                    aria-label={item.label}
                    aria-description="Press Backspace or Delete to remove"
                  >
                    {item.label}
                  </BaseCombobox.Chip>
                );
              })}
              <BaseCombobox.Input
                data-slot="combobox-input"
                className={styles.input()}
                {...inputProps}
              />
            </BaseCombobox.Chips>
          ) : (
            <>
              <BaseCombobox.Input
                data-slot="combobox-input"
                className={styles.input()}
                {...inputProps}
              />
              <BaseCombobox.Trigger className={styles.trigger()} aria-label="Show options">
                <ChevronIcon />
              </BaseCombobox.Trigger>
            </>
          )}
        </BaseCombobox.InputGroup>
        <BaseCombobox.Portal container={container ?? undefined}>
          <BaseCombobox.Positioner className={styles.positioner()} align="start" sideOffset={4}>
            <BaseCombobox.Popup data-slot="combobox-popup" className={styles.popup()}>
              <BaseCombobox.Status className={styles.status()}>
                <ResultCount />
              </BaseCombobox.Status>
              <BaseCombobox.Empty className={styles.empty()}>{message}</BaseCombobox.Empty>
              <BaseCombobox.List className={styles.list()}>
                {(item: ComboboxItem) => (
                  <BaseCombobox.Item
                    key={item.value}
                    value={item}
                    data-slot="combobox-item"
                    className={styles.item()}
                  >
                    <BaseCombobox.ItemIndicator className={styles.indicator()}>
                      <CheckIcon />
                    </BaseCombobox.ItemIndicator>
                    {isCreate(item) ? (
                      item.label
                    ) : (
                      <Highlight text={item.label} query={highlight} />
                    )}
                  </BaseCombobox.Item>
                )}
              </BaseCombobox.List>
            </BaseCombobox.Popup>
          </BaseCombobox.Positioner>
        </BaseCombobox.Portal>
      </BaseCombobox.Root>
    </div>
  );
}

function toList(value: string | string[] | undefined): string[] {
  if (value === undefined || value === "") return [];
  return Array.isArray(value) ? value : [value];
}

function isCreate(item: ComboboxItem): item is CreateItem {
  return "create" in item;
}

/** "3 results", for screen readers, as the list filters. */
function ResultCount() {
  const count = BaseCombobox.useFilteredItems<ComboboxItem>().filter(
    (item) => !isCreate(item),
  ).length;
  if (count === 0) return null;
  return <>{count === 1 ? "1 result" : `${count} results`}</>;
}

/** The label with the typed text in bold. */
function Highlight({ text, query }: { text: string; query: string }): ReactNode {
  const start = query ? text.toLocaleLowerCase().indexOf(query.toLocaleLowerCase()) : -1;
  if (start < 0) return text;
  return (
    <span>
      {text.slice(0, start)}
      <mark>{text.slice(start, start + query.length)}</mark>
      {text.slice(start + query.length)}
    </span>
  );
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

function CheckIcon() {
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
      <path d="M5 12l5 5 9-11" />
    </svg>
  );
}
