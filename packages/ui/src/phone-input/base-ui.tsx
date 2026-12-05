"use client";

import { Combobox } from "@base-ui/react/combobox";
import {
  AsYouType,
  type CountryCode,
  getCountries,
  getCountryCallingCode,
  getExampleNumber,
  isValidPhoneNumber,
  parsePhoneNumberFromString,
  validatePhoneNumberLength,
} from "libphonenumber-js";
import examples from "libphonenumber-js/mobile/examples";
import {
  type ChangeEvent,
  type FocusEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { type PhoneInputProps, phoneInputStyles } from "./styles";

interface Country {
  code: CountryCode;
  name: string;
  dial: string;
}

/** Adjectives for the length message ("Indian numbers have 10 digits"); other countries use their name. */
const adjectives: Record<string, string> = {
  AE: "Emirati",
  AR: "Argentine",
  AT: "Austrian",
  AU: "Australian",
  BD: "Bangladeshi",
  BE: "Belgian",
  BR: "Brazilian",
  CA: "Canadian",
  CH: "Swiss",
  CL: "Chilean",
  CN: "Chinese",
  CO: "Colombian",
  CZ: "Czech",
  DE: "German",
  DK: "Danish",
  EG: "Egyptian",
  ES: "Spanish",
  FI: "Finnish",
  FR: "French",
  GB: "UK",
  GR: "Greek",
  HK: "Hong Kong",
  HU: "Hungarian",
  ID: "Indonesian",
  IE: "Irish",
  IL: "Israeli",
  IN: "Indian",
  IT: "Italian",
  JP: "Japanese",
  KE: "Kenyan",
  KR: "South Korean",
  LK: "Sri Lankan",
  MX: "Mexican",
  MY: "Malaysian",
  NG: "Nigerian",
  NL: "Dutch",
  NO: "Norwegian",
  NP: "Nepali",
  NZ: "New Zealand",
  PE: "Peruvian",
  PH: "Philippine",
  PK: "Pakistani",
  PL: "Polish",
  PT: "Portuguese",
  RO: "Romanian",
  SA: "Saudi",
  SE: "Swedish",
  SG: "Singapore",
  TH: "Thai",
  TR: "Turkish",
  TW: "Taiwanese",
  UA: "Ukrainian",
  US: "US",
  VN: "Vietnamese",
  ZA: "South African",
};

const regionNames = (() => {
  try {
    return new Intl.DisplayNames(["en"], { type: "region" });
  } catch {
    return null;
  }
})();

const allCountries: Country[] = getCountries()
  .map((code) => ({
    code,
    name: regionNames?.of(code) ?? code,
    dial: getCountryCallingCode(code),
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

const byCode = new Map(allCountries.map((country) => [country.code, country]));

function toCountryCode(code: string | undefined): CountryCode | undefined {
  const upper = code?.toUpperCase();
  return upper && byCode.has(upper as CountryCode) ? (upper as CountryCode) : undefined;
}

/** A country matches when a word of its name, its code or its dialling code starts with the query. */
function matches(country: Country, query: string): boolean {
  const q = query.trim().toLowerCase().replace(/^\+/, "");
  if (!q) return true;
  if (country.code.toLowerCase().startsWith(q) || country.dial.startsWith(q)) return true;
  const name = country.name.toLowerCase();
  return name.startsWith(q) || name.split(/[\s-]+/).some((word) => word.startsWith(q));
}

/** The digits a number in this country has, from its example mobile number. */
function expectedDigits(code: CountryCode): number | undefined {
  return getExampleNumber(code, examples)?.nationalNumber.length;
}

/** The message for a number that is not valid, or null when it is valid or empty. */
function checkNumber(digits: string, code: CountryCode): string | null {
  if (!digits) return null;
  const length = validatePhoneNumberLength(digits, code);
  const country = byCode.get(code);
  const adjective = adjectives[code];
  if (length) {
    const expected = expectedDigits(code);
    if (expected) {
      return adjective
        ? `${adjective} numbers have ${expected} digits`
        : `Numbers in ${country?.name ?? code} have ${expected} digits`;
    }
  }
  if (length || !isValidPhoneNumber(digits, code)) {
    return adjective
      ? `Enter a valid ${adjective} number`
      : `Enter a valid number for ${country?.name ?? code}`;
  }
  return null;
}

const maxDigits = (code: CountryCode) => 15 - getCountryCallingCode(code).length;

const format = (digits: string, code: CountryCode) =>
  digits ? new AsYouType(code).input(digits) : "";

const toE164 = (digits: string, code: CountryCode) =>
  digits ? `+${getCountryCallingCode(code)}${digits}` : "";

/** Splits an E.164 value into its country and national digits, keeping `fallback` when it fits. */
function parseValue(
  value: string | undefined,
  fallback: CountryCode,
): { country: CountryCode; digits: string } {
  if (!value) return { country: fallback, digits: "" };
  const parsed = parsePhoneNumberFromString(value);
  if (parsed) {
    const sameCode = getCountryCallingCode(fallback) === parsed.countryCallingCode;
    return {
      country: sameCode ? fallback : (parsed.country ?? fallback),
      digits: parsed.nationalNumber,
    };
  }
  const dial = getCountryCallingCode(fallback);
  const raw = value.replace(/\D/g, "");
  return { country: fallback, digits: raw.startsWith(dial) ? raw.slice(dial.length) : raw };
}

function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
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
      className="size-icon-sm"
    >
      <path d="M5 12l5 5L20 7" />
    </svg>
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
      className="size-icon-sm shrink-0"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}

function ErrorIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9l6 6M15 9l-6 6" />
    </svg>
  );
}

/** A country select and a number field that formats as the person types and stores E.164. */
export function PhoneInput({
  value,
  defaultValue,
  onValueChange,
  defaultCountry,
  countries,
  size,
  error,
  container,
  defaultOpen,
  className,
  disabled,
  name,
  id,
  onBlur,
  "aria-describedby": describedBy,
  ...props
}: PhoneInputProps) {
  const styles = phoneInputStyles({ size });
  const options = useMemo(() => {
    if (!countries?.length) return allCountries;
    const wanted = new Set(countries.map((code) => code.toUpperCase()));
    return allCountries.filter((country) => wanted.has(country.code));
  }, [countries]);
  const fallback = toCountryCode(defaultCountry) ?? options[0]?.code ?? ("US" as CountryCode);

  const initial = parseValue(value ?? defaultValue, fallback);
  const [country, setCountry] = useState<CountryCode>(initial.country);
  const [digits, setDigits] = useState(initial.digits);
  const [message, setMessage] = useState<string | null>(null);
  const emitted = useRef(toE164(initial.digits, initial.country));
  const caretAfter = useRef<{ input: HTMLInputElement; digits: number } | null>(null);
  const [open, setOpen] = useState(Boolean(defaultOpen));
  const listRef = useRef<HTMLDivElement>(null);

  // The list opens scrolled to the picked country.
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      const list = listRef.current;
      const picked = list?.querySelector<HTMLElement>("[data-selected]");
      if (list && picked) list.scrollTop = picked.offsetTop - list.clientHeight / 2;
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);
  const errorId = useId();
  const countryNameId = useId();

  // A controlled value that changes from outside replaces what the field shows.
  useEffect(() => {
    if (value === undefined || value === emitted.current) return;
    const next = parseValue(value, country);
    emitted.current = value;
    setCountry(next.country);
    setDigits(next.digits);
  }, [value, country]);

  const commit = (nextDigits: string, nextCountry: CountryCode) => {
    setDigits(nextDigits);
    setCountry(nextCountry);
    const e164 = toE164(nextDigits, nextCountry);
    if (message && !checkNumber(nextDigits, nextCountry)) setMessage(null);
    if (e164 !== emitted.current) {
      emitted.current = e164;
      onValueChange?.(e164);
    }
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const raw = input.value;
    // A pasted international number picks its own country.
    if (raw.trim().startsWith("+") && options.length > 1) {
      const parsed = parsePhoneNumberFromString(raw);
      const code = parsed?.country;
      if (parsed && code && options.some((c) => c.code === code)) {
        commit(parsed.nationalNumber, code);
        return;
      }
    }
    const caret = input.selectionStart ?? raw.length;
    const digitsBeforeCaret = raw.slice(0, caret).replace(/\D/g, "").length;
    const nextDigits = raw.replace(/\D/g, "").slice(0, maxDigits(country));
    // Editing in the middle keeps the caret after the same digit once the number is reformatted.
    caretAfter.current = caret < raw.length ? { input, digits: digitsBeforeCaret } : null;
    commit(nextDigits, country);
  };

  useLayoutEffect(() => {
    const pending = caretAfter.current;
    if (!pending) return;
    caretAfter.current = null;
    const formatted = pending.input.value;
    let seen = 0;
    let position = 0;
    while (position < formatted.length && seen < pending.digits) {
      if (/\d/.test(formatted.charAt(position))) seen++;
      position++;
    }
    pending.input.setSelectionRange(position, position);
  });

  const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
    setMessage(checkNumber(digits, country));
    onBlur?.(event);
  };

  const current = byCode.get(country) ?? allCountries[0];
  const shownError = error ?? message;
  const fixed = options.length <= 1;
  const describedByIds =
    [describedBy, fixed ? countryNameId : undefined, shownError ? errorId : undefined]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className={styles.root({ className })} data-slot="phone-input">
      <div className={styles.field()}>
        {fixed ? (
          <span className={styles.prefix()}>
            <span className={styles.code()} aria-hidden="true">
              {current?.code}
            </span>
            <span className={styles.dial()} aria-hidden="true">
              +{current?.dial}
            </span>
            <span id={countryNameId} className="sr-only">
              {`${current?.name} +${current?.dial}`}
            </span>
          </span>
        ) : (
          <Combobox.Root<Country>
            items={options}
            value={current ?? null}
            open={open}
            onOpenChange={setOpen}
            disabled={disabled}
            onValueChange={(next) => {
              if (!next) return;
              commit(digits.slice(0, maxDigits(next.code)), next.code);
              if (message) setMessage(checkNumber(digits, next.code));
            }}
            isItemEqualToValue={(item, selected) => item.code === selected.code}
            itemToStringLabel={(item) => `${item.name} +${item.dial}`}
            itemToStringValue={(item) => item.code}
            filter={(item, query) => matches(item, query)}
          >
            <Combobox.Trigger
              className={styles.trigger()}
              aria-label={current ? `Country: ${current.name} +${current.dial}` : "Country"}
            >
              <span className={styles.code()}>{current?.code}</span>
              <span className={styles.dial()}>+{current?.dial}</span>
              <ChevronIcon className={styles.chevron()} />
            </Combobox.Trigger>
            <Combobox.Portal container={container ?? undefined}>
              <Combobox.Positioner align="start" sideOffset={6} className="z-(--z-modal)">
                <Combobox.Popup className={styles.popup()} aria-label="Countries">
                  <div className={styles.searchRow()}>
                    <SearchIcon />
                    <Combobox.Input
                      className={styles.search()}
                      placeholder="Search"
                      aria-label="Search countries"
                    />
                  </div>
                  <Combobox.Empty className={styles.empty()}>No countries found</Combobox.Empty>
                  <Combobox.List ref={listRef} className={styles.list()}>
                    {(item: Country) => (
                      <Combobox.Item key={item.code} value={item} className={styles.item()}>
                        <Combobox.ItemIndicator>
                          <CheckIcon />
                        </Combobox.ItemIndicator>
                        <span className="col-start-2 truncate">
                          {item.name} <span className={styles.itemDial()}>+{item.dial}</span>
                        </span>
                      </Combobox.Item>
                    )}
                  </Combobox.List>
                </Combobox.Popup>
              </Combobox.Positioner>
            </Combobox.Portal>
          </Combobox.Root>
        )}
        <input
          {...props}
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          className={styles.input()}
          value={format(digits, country)}
          onChange={handleChange}
          onBlur={handleBlur}
          disabled={disabled}
          aria-invalid={shownError ? true : undefined}
          aria-describedby={describedByIds}
        />
      </div>
      {name ? <input type="hidden" name={name} value={toE164(digits, country)} /> : null}
      {shownError ? (
        <p id={errorId} className={styles.error()}>
          <ErrorIcon />
          {shownError}
        </p>
      ) : null}
    </div>
  );
}
