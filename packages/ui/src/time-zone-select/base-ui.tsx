"use client";

import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { useEffect, useMemo, useState } from "react";
import { Temporal } from "temporal-polyfill";
import { comboboxStyles } from "../combobox";
import { type TimeZoneSelectProps, timeZoneSelectStyles } from "./styles";

/** One row of the list: an IANA zone under its city, or another city in the same zone. */
export interface TimeZoneEntry {
  /** Unique per row: the zone, or "zone|city" for another city in it. */
  id: string;
  /** The IANA zone the row picks, such as "Asia/Kolkata". */
  zone: string;
  /** "Kolkata, India". */
  label: string;
  /** "UTC+5:30", for the given moment. */
  offset: string;
  /** Minutes ahead of UTC, for sorting. */
  minutes: number;
}

/** Older zone names that some browsers still report, with the names the time zone database uses. */
const renamed: Record<string, string> = {
  "Africa/Asmera": "Africa/Asmara",
  "America/Buenos_Aires": "America/Argentina/Buenos_Aires",
  "America/Catamarca": "America/Argentina/Catamarca",
  "America/Coral_Harbour": "America/Atikokan",
  "America/Cordoba": "America/Argentina/Cordoba",
  "America/Godthab": "America/Nuuk",
  "America/Indianapolis": "America/Indiana/Indianapolis",
  "America/Jujuy": "America/Argentina/Jujuy",
  "America/Louisville": "America/Kentucky/Louisville",
  "America/Mendoza": "America/Argentina/Mendoza",
  "Asia/Calcutta": "Asia/Kolkata",
  "Asia/Katmandu": "Asia/Kathmandu",
  "Asia/Rangoon": "Asia/Yangon",
  "Asia/Saigon": "Asia/Ho_Chi_Minh",
  "Atlantic/Faeroe": "Atlantic/Faroe",
  "Europe/Kiev": "Europe/Kyiv",
  "Pacific/Enderbury": "Pacific/Kanton",
  "Pacific/Ponape": "Pacific/Pohnpei",
  "Pacific/Truk": "Pacific/Chuuk",
};

/**
 * Cities people search for that have no zone of their own, by the zone they keep time in. They
 * are listed as extra rows that pick that zone.
 */
const otherCities: Record<string, string[]> = {
  "Asia/Kolkata": ["Mumbai", "Delhi", "Bengaluru", "Chennai", "Hyderabad", "Pune", "Kolhapur"],
  "America/Los_Angeles": ["San Francisco", "Seattle"],
  "America/New_York": ["Washington", "Boston"],
  "America/Chicago": ["Dallas", "Houston"],
  "America/Toronto": ["Ottawa"],
  "Asia/Shanghai": ["Beijing"],
  "Asia/Tokyo": ["Osaka"],
  "Asia/Dubai": ["Abu Dhabi"],
  "Australia/Sydney": ["Canberra"],
  "Europe/Berlin": ["Munich", "Frankfurt"],
};

const canonical = (zone: string) => renamed[zone] ?? zone;

/** "Asia/Kolkata" → "Kolkata", "America/Argentina/Buenos_Aires" → "Buenos Aires". */
const cityOf = (zone: string) => (zone.split("/").pop() ?? zone).replaceAll("_", " ");

let countries: Map<string, string> | undefined;

/**
 * The country of each zone, read from the browser's region data (Intl.Locale time zones) and
 * named by Intl.DisplayNames. Where the browser has no such data, zones show their city only.
 */
function zoneCountries(): Map<string, string> {
  if (countries) return countries;
  countries = new Map();
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const names = new Intl.DisplayNames(["en"], { type: "region" });
  for (const a of letters) {
    for (const b of letters) {
      const locale = new Intl.Locale(`und-${a}${b}`) as Intl.Locale & {
        getTimeZones?: () => string[] | undefined;
        timeZones?: string[];
      };
      const zones = locale.getTimeZones?.() ?? locale.timeZones;
      if (!zones?.length) continue;
      // Retired codes (such as JT for Johnston Island) have no name and are skipped.
      const country = names.of(`${a}${b}`);
      if (!country || country === `${a}${b}`) continue;
      for (const zone of zones) {
        if (!countries.has(canonical(zone))) countries.set(canonical(zone), country);
      }
    }
  }
  return countries;
}

/** "UTC+5:30", "UTC-4", "UTC+0". */
export function formatUtcOffset(minutes: number): string {
  const sign = minutes < 0 ? "-" : "+";
  const size = Math.abs(minutes);
  const rest = size % 60;
  return `UTC${sign}${Math.floor(size / 60)}${rest ? `:${String(rest).padStart(2, "0")}` : ""}`;
}

/** The device's zone, by its current name. */
export function deviceTimeZone(): string {
  return canonical(Temporal.Now.timeZoneId());
}

/**
 * Every zone and extra city with its UTC offset at `now`, sorted by offset and then name. Offsets
 * come from Temporal, so a zone with daylight saving shows the offset in force at `now`.
 */
export function listTimeZones(
  now: Temporal.Instant = Temporal.Now.instant(),
  include: string[] = [],
): TimeZoneEntry[] {
  const supported =
    typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
  const zones = new Set(["UTC", ...supported, ...include].map(canonical));
  const country = zoneCountries();
  const entries: TimeZoneEntry[] = [];
  for (const zone of zones) {
    let minutes: number;
    try {
      minutes = Math.round(now.toZonedDateTimeISO(zone).offsetNanoseconds / 6e10);
    } catch {
      continue;
    }
    const offset = formatUtcOffset(minutes);
    const name = country.get(zone);
    for (const city of [cityOf(zone), ...(otherCities[zone] ?? [])]) {
      entries.push({
        id: city === cityOf(zone) ? zone : `${zone}|${city}`,
        zone,
        label: name ? `${city}, ${name}` : city,
        offset,
        minutes,
      });
    }
  }
  return entries.sort((a, b) => a.minutes - b.minutes || a.label.localeCompare(b.label));
}

const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase();

/**
 * Whether a row matches the typed text: every typed word starts a word of the city, country or
 * zone name, or is part of the offset ("+5:30", "utc-4"). Extra cities match by their own name.
 */
export function matchesTimeZone(entry: TimeZoneEntry, query: string): boolean {
  const zone = entry.id === entry.zone ? entry.zone.replaceAll(/[/_]/g, " ") : "";
  const words = fold(`${entry.label} ${zone}`).split(/[\s,]+/);
  const offset = fold(entry.offset);
  return fold(query)
    .split(/[\s,]+/)
    .filter(Boolean)
    .every((token) => offset.includes(token) || words.some((word) => word.startsWith(token)));
}

interface Group {
  value: string;
  items: TimeZoneEntry[];
}

/**
 * Finds a time zone by city, country or offset. The value is an IANA zone ("Asia/Kolkata"). The
 * device's zone is listed first, and offsets are worked out for the current date.
 */
export function TimeZoneSelect({
  value,
  defaultValue,
  onValueChange,
  showCurrentTime = false,
  defaultInputValue,
  placeholder = "Select a time zone",
  size,
  invalid,
  disabled,
  required,
  name,
  id,
  open,
  defaultOpen = false,
  onOpenChange,
  container,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  ...data
}: TimeZoneSelectProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultValue);
  const [openState, setOpenState] = useState(defaultOpen);
  const isOpen = open ?? openState;
  const selected = value ?? uncontrolled;
  const [now, setNow] = useState(() => Temporal.Now.instant());

  // Offsets and clocks are read again whenever the list opens, and each minute for the clocks.
  useEffect(() => {
    if (isOpen) setNow(Temporal.Now.instant());
  }, [isOpen]);
  useEffect(() => {
    if (!showCurrentTime) return;
    const timer = setInterval(() => setNow(Temporal.Now.instant()), 60_000);
    return () => clearInterval(timer);
  }, [showCurrentTime]);

  const minute = Math.floor(now.epochMilliseconds / 60_000);
  // Offsets change at most once a minute, so the list is worked out again only then.
  const entries = useMemo(() => listTimeZones(now, selected ? [selected] : []), [minute, selected]);
  const detected = useMemo(() => (isOpen ? deviceTimeZone() : undefined), [isOpen]);
  const groups: Group[] = useMemo(() => {
    const first = entries.find((entry) => entry.id === detected);
    const rest = entries.filter((entry) => entry !== first);
    return first
      ? [
          { value: "detected", items: [first] },
          { value: "all", items: rest },
        ]
      : [{ value: "all", items: rest }];
  }, [entries, detected]);

  const current = selected ? canonical(selected) : undefined;
  const selectedEntry = entries.find((entry) => entry.id === current) ?? null;
  const clock = (zone: string) =>
    now.toZonedDateTimeISO(zone).toLocaleString(undefined, { hour: "numeric", minute: "2-digit" });

  const styles = timeZoneSelectStyles({ size });
  const list = comboboxStyles();

  return (
    <div data-slot="time-zone-select" className={styles.root({ className })}>
      <BaseCombobox.Root<TimeZoneEntry>
        items={groups}
        value={selectedEntry}
        onValueChange={(entry) => {
          if (!entry) return;
          if (value === undefined) setUncontrolled(entry.zone);
          onValueChange?.(entry.zone);
        }}
        filter={matchesTimeZone}
        itemToStringLabel={(entry) => entry.zone}
        itemToStringValue={(entry) => entry.zone}
        isItemEqualToValue={(a, b) => a.id === b.id}
        defaultInputValue={defaultInputValue}
        open={isOpen}
        onOpenChange={(next) => {
          setOpenState(next);
          onOpenChange?.(next);
        }}
        disabled={disabled}
        required={required}
        name={name}
      >
        <BaseCombobox.Trigger
          id={id}
          data-slot="time-zone-select-trigger"
          className={styles.trigger()}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={ariaDescribedBy}
          aria-invalid={invalid || undefined}
          {...data}
        >
          <span className={styles.globe()}>
            <GlobeIcon />
          </span>
          <span className={styles.value()} data-placeholder={current ? undefined : ""}>
            {current ?? placeholder}
          </span>
          {current ? (
            <span className={styles.meta()}>
              {showCurrentTime ? `${clock(current)} · ` : ""}
              {selectedEntry?.offset}
            </span>
          ) : null}
          <span className={styles.chevron()}>
            <ChevronIcon />
          </span>
        </BaseCombobox.Trigger>
        <BaseCombobox.Portal container={container ?? undefined}>
          <BaseCombobox.Positioner className={list.positioner()} align="start" sideOffset={4}>
            <BaseCombobox.Popup
              data-slot="time-zone-select-popup"
              aria-label="Time zones"
              className={list.popup()}
            >
              <div className={styles.search()}>
                <span className={styles.searchIcon()}>
                  <SearchIcon />
                </span>
                <BaseCombobox.Input
                  data-slot="time-zone-select-input"
                  className={styles.input()}
                  placeholder="Search city, country or offset"
                  aria-label="Search time zones"
                />
              </div>
              <BaseCombobox.Empty className={list.empty()}>
                No time zones match your search
              </BaseCombobox.Empty>
              <BaseCombobox.List className={list.list()}>
                {(group: Group) => (
                  <BaseCombobox.Group key={group.value} items={group.items}>
                    <BaseCombobox.Collection>
                      {(entry: TimeZoneEntry) => (
                        <BaseCombobox.Item
                          key={entry.id}
                          value={entry}
                          data-slot="time-zone-select-item"
                          className={list.item()}
                        >
                          <BaseCombobox.ItemIndicator className={list.indicator()}>
                            <CheckIcon />
                          </BaseCombobox.ItemIndicator>
                          <span className={styles.option()}>
                            <span className={styles.label()}>
                              {entry.label}
                              <span className={styles.offset()}>{entry.offset}</span>
                            </span>
                            {group.value === "detected" ? (
                              <span className={styles.detected()}>Detected from this device</span>
                            ) : null}
                          </span>
                          {showCurrentTime ? (
                            <span className={styles.time()}>{clock(entry.zone)}</span>
                          ) : null}
                        </BaseCombobox.Item>
                      )}
                    </BaseCombobox.Collection>
                    {group.value === "detected" ? (
                      <BaseCombobox.Separator className={styles.separator()} />
                    ) : null}
                  </BaseCombobox.Group>
                )}
              </BaseCombobox.List>
            </BaseCombobox.Popup>
          </BaseCombobox.Positioner>
        </BaseCombobox.Portal>
      </BaseCombobox.Root>
    </div>
  );
}

function GlobeIcon() {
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
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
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
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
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
