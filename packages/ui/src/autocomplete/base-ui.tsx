"use client";

import { Autocomplete as BaseAutocomplete } from "@base-ui/react/autocomplete";
import { useEffect, useRef, useState } from "react";
import { type AutocompleteProps, autocompleteStyles } from "./styles";

/**
 * A text input that suggests values but accepts anything typed. Suggestions come from
 * `getSuggestions`, sync or async; Esc closes them and keeps the text.
 */
export function Autocomplete({
  value,
  defaultValue = "",
  onValueChange,
  getSuggestions,
  loadingMessage = "Searching…",
  suggestionIcon,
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
}: AutocompleteProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultValue);
  const text = value ?? uncontrolled;
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const latest = useRef(0);
  const getSuggestionsRef = useRef(getSuggestions);
  getSuggestionsRef.current = getSuggestions;

  const load = (query: string) => {
    const ticket = ++latest.current;
    const result = getSuggestionsRef.current(query);
    if (!isPromise(result)) {
      setSuggestions(result);
      setLoading(false);
      return;
    }
    setLoading(true);
    result.then(
      (list) => {
        if (ticket !== latest.current) return;
        setSuggestions(list);
        setLoading(false);
      },
      () => {
        if (ticket !== latest.current) return;
        setSuggestions([]);
        setLoading(false);
      },
    );
  };

  // Suggestions for the text the field starts with, once.
  const initial = useRef(text);
  useEffect(() => {
    if (initial.current) load(initial.current);
  }, []);

  const styles = autocompleteStyles({ size });
  const empty = !loading && suggestions.length === 0;

  return (
    <div data-slot="autocomplete" className={styles.root({ className })}>
      <BaseAutocomplete.Root
        items={suggestions}
        filter={null}
        value={text}
        onValueChange={(next) => {
          if (value === undefined) setUncontrolled(next);
          onValueChange?.(next);
          load(next);
        }}
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={(next) => onOpenChange?.(next)}
        disabled={disabled}
        required={required}
        name={name}
        form={form}
      >
        <BaseAutocomplete.InputGroup className={styles.group()}>
          <span className={styles.icon()}>
            <SearchIcon />
          </span>
          <BaseAutocomplete.Input
            id={id}
            data-slot="autocomplete-input"
            className={styles.input()}
            placeholder={placeholder}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            aria-describedby={ariaDescribedBy}
            aria-invalid={invalid || undefined}
            {...data}
          />
        </BaseAutocomplete.InputGroup>
        <BaseAutocomplete.Portal container={container ?? undefined} hidden={empty}>
          <BaseAutocomplete.Positioner className={styles.positioner()} align="start" sideOffset={4}>
            <BaseAutocomplete.Popup
              data-slot="autocomplete-popup"
              className={styles.popup()}
              aria-busy={loading || undefined}
            >
              <BaseAutocomplete.Status className={styles.status()}>
                {loading ? (
                  <span className={styles.loading()}>
                    <Spinner />
                    {loadingMessage}
                  </span>
                ) : null}
              </BaseAutocomplete.Status>
              <BaseAutocomplete.List className={styles.list()}>
                {(suggestion: string) => (
                  <BaseAutocomplete.Item
                    key={suggestion}
                    value={suggestion}
                    data-slot="autocomplete-item"
                    className={styles.item()}
                  >
                    {suggestionIcon}
                    {suggestion}
                  </BaseAutocomplete.Item>
                )}
              </BaseAutocomplete.List>
            </BaseAutocomplete.Popup>
          </BaseAutocomplete.Positioner>
        </BaseAutocomplete.Portal>
      </BaseAutocomplete.Root>
    </div>
  );
}

function isPromise(value: unknown): value is Promise<string[]> {
  return typeof (value as Promise<string[]> | null)?.then === "function";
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
      <path d="M20 20l-4-4" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg
      data-slot="spinner"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="motion-safe:animate-spin"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
