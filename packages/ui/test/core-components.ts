import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * Kolam's core components, by spec sheet, as registry item names. The first eight sheets hold 77,
 * Icon and Illustration among them; "Chat & code" holds 8 (85 in all). The registry must hold exactly
 * these core components: add a name here in the same change that adds a component folder.
 */
export const coreComponentGroups = {
  "Buttons & text entry": [
    "button",
    "button-group",
    "toggle",
    "toggle-group",
    "segmented-control",
    "copy-button",
    "input",
    "label",
    "field",
    "textarea",
    "input-group",
    "number-field",
    "input-otp",
  ],
  "Choices & pickers": [
    "checkbox",
    "radio-group",
    "switch",
    "slider",
    "rating",
    "select",
    "native-select",
    "combobox",
    "autocomplete",
    "tags-input",
    "phone-input",
    "color-picker",
    "file-upload",
    "questionnaire",
  ],
  Overlays: [
    "dialog",
    "alert-dialog",
    "drawer",
    "sheet",
    "popover",
    "hover-card",
    "tooltip",
    "dropdown-menu",
    "context-menu",
  ],
  Navigation: [
    "tabs",
    "breadcrumb",
    "pagination",
    "navigation-menu",
    "menubar",
    "sidebar",
    "command-palette",
    "stepper",
    "toolbar",
  ],
  "Data display & media": [
    "avatar",
    "badge",
    "icon",
    "illustration",
    "item",
    "kbd",
    "table",
    "tree-view",
    "carousel",
  ],
  Feedback: ["alert", "toast", "progress", "meter", "spinner", "skeleton", "empty-state"],
  Layout: [
    "card",
    "accordion",
    "collapsible",
    "separator",
    "aspect-ratio",
    "scroll-area",
    "resizable",
    "sortable",
    "direction",
    "typography",
  ],
  "Date & time": [
    "calendar",
    "date-picker",
    "date-range-picker",
    "time-picker",
    "time-zone-select",
    "recurrence-editor",
  ],
  "Chat & code": [
    "code-block",
    "bubble",
    "message",
    "marker",
    "message-scroller",
    "attachment",
    "trace",
    "prompt-input",
  ],
} as const;

export const coreComponents: string[] = Object.values(coreComponentGroups).flat();

/** The free effects for landing pages. */
export const landingEffects = [
  "marquee",
  "number-roll",
  "pulli-field",
  "glow-card",
  "text-shimmer",
  "typewriter",
];

/** The kolam line-art effects: loading, success and empty states. */
export const lineArtEffects = ["kolam-check", "kolam-pattern", "kolam-spinner"];

const src = fileURLToPath(new URL("../src/", import.meta.url));

/** The `meta` of each motion item, by name: every component item that names its family. */
export const effectMeta: Readonly<Record<string, { family: string; group?: string }>> =
  Object.fromEntries(
    readdirSync(src, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map(({ name }) => [
        name,
        JSON.parse(readFileSync(`${src}${name}/item.json`, "utf8")).meta ?? {},
      ])
      .filter(([, meta]) => typeof meta.family === "string"),
  );

/** The motion items: component items that bring a page to life, kept apart from the core set. */
export const effects = Object.keys(effectMeta).sort();

/** The backgrounds among them. */
export const backgrounds = effects.filter((name) => effectMeta[name]?.family === "backgrounds");

/** The data components: the data table and the chart cards, Advanced entries outside the core set. */
export const dataComponents = ["bar-list", "chart", "data-table", "stat-card"];

/**
 * Component items in the UI package that are not core components: the registry build's test item,
 * the theme provider, which sets the mode for the page rather than drawing a component, the
 * motion effects and the data components.
 */
export const notCoreComponents = ["placeholder", "theme-provider", ...effects, ...dataComponents];
