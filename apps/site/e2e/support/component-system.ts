/**
 * How each core component takes part in the shared size, corner, focus and disabled system.
 * The cross-component checks read this table, and fail when a component folder has no row, so a
 * new component has to say which of its parts are controls, badges, overlays or cards.
 *
 * Selectors match parts on the component's states demo (`/preview/<name>?view=states`).
 */

export type Corner = "control" | "badge" | "overlay" | "card" | "full";
export type Size = "sm" | "md" | "lg";

/** The corner radius of each category at the default radius setting, in px. */
export const cornerRadius: Record<Exclude<Corner, "full">, number> = {
  control: 8,
  badge: 6,
  overlay: 10,
  card: 12,
};

/** The control height of each size at the default density, in px. */
export const controlHeight: Record<Size, number> = { sm: 32, md: 38, lg: 44 };

export interface SystemRow {
  /** Parts whose corners follow a category. */
  corners?: [selector: string, corner: Corner][];
  /** The sizes the control takes, and the part that carries the height (on /system/sizes). */
  sizes?: { sizes: Size[]; part: string };
  /**
   * Focusable parts that show focus another way, each with the reason. Every other focusable
   * element on the states demo must show the ring (buttons, tabs, cards, triggers) or the accent
   * border and halo (text fields).
   */
  focusExceptions?: [selector: string, reason: string][];
  /** Buttons drawn as form fields, which show the field focus instead of the ring. */
  fieldTriggers?: string[];
  /**
   * Items inside a widget (options, menu items, tabs, days) that show disabled by dimming their
   * text to the faint token, so the widget around them keeps its full contrast.
   */
  disabledItems?: string;
  /** Disabled-looking parts that are not controls, each with the reason. */
  disabledExceptions?: [selector: string, reason: string][];
  /** Why the component has nothing for a check to measure, or keeps its own corners. */
  note?: string;
}

const s = (slot: string) => `[data-slot="${slot}"]`;
const allSizes: Size[] = ["sm", "md", "lg"];

/** Items in a list or menu show focus by the highlight that follows the arrow keys. */
export const highlightedItems =
  "[role=option], [role=menuitem], [role=menuitemcheckbox], [role=menuitemradio]";

const menuItems = "[role=menuitem], [role=menuitemcheckbox], [role=menuitemradio]";

export const componentSystem: Record<string, SystemRow> = {
  accordion: {
    corners: [[s("accordion-trigger"), "control"]],
    disabledItems: s("accordion-trigger"),
  },
  alert: { corners: [[s("alert"), "control"]] },
  "alert-dialog": {
    corners: [
      [s("alert-dialog-content"), "overlay"],
      [s("button"), "control"],
    ],
  },
  "aspect-ratio": { note: "A frame for media: it takes the corners of what it holds." },
  attachment: {
    corners: [
      [s("attachment-chip"), "control"],
      [`${s("attachment-thumbnail")} img`, "control"],
      [`${s("attachment-thumbnail")} ${s("button")}`, "full"],
      [`${s("attachment")}[data-kind="image"] > img`, "card"],
    ],
    focusExceptions: [
      [
        `${s("attachment-name")}[href]`,
        "The name's link covers the whole chip, so its ring is drawn around the chip.",
      ],
    ],
    note: "A 48 px chip in the prompt or a message; only the remove button and the link are controls.",
  },
  autocomplete: {
    corners: [
      [s("autocomplete-input"), "control"],
      [s("autocomplete-popup"), "overlay"],
      [s("autocomplete-item"), "badge"],
    ],
    sizes: { sizes: allSizes, part: s("autocomplete-input") },
  },
  avatar: { corners: [[s("avatar-status"), "full"]] },
  badge: {
    corners: [
      [s("badge"), "badge"],
      [s("badge-dot"), "full"],
    ],
  },
  breadcrumb: { note: "Text links between separators: no box of their own." },
  button: {
    corners: [[s("button"), "control"]],
    sizes: { sizes: allSizes, part: s("button") },
  },
  bubble: {
    corners: [[s("bubble-reaction"), "full"]],
    note: "The surface keeps 16 px corners, 4 px where it groups; reactions are 24 px pills.",
  },
  marker: {
    corners: [
      [`${s("marker")}[data-variant="bordered"]`, "overlay"],
      [`${s("marker-action")} ${s("button")}`, "control"],
    ],
    note: "Lines of text on the thread; only a bordered row has a surface, and its action is a button.",
  },
  "message-scroller": {
    corners: [["[data-scroller-jump]", "full"]],
    focusExceptions: [
      [
        s("message-scroller-viewport"),
        "A scroll region clips what sits outside it, so its ring is drawn inside the edge.",
      ],
    ],
    note: "The conversation fills its parent; only the jump button is a control, a 32 px pill.",
  },
  message: {
    corners: [[`${s("message-actions")} ${s("button")}`, "control"]],
    note: "Text on the thread: a user's words sit in a bubble, and the actions are 28 px icon buttons.",
  },
  "button-group": {
    corners: [
      [`${s("button-group")} > :first-child, ${s("button-group")} > :last-child`, "control"],
    ],
  },
  calendar: {
    corners: [[`${s("calendar-day")}:not([data-in-range])`, "control"]],
    disabledItems: s("calendar-day"),
  },
  card: { corners: [[`${s("card")}:not([data-layout-style="inset"] *)`, "card"]] },
  carousel: { corners: [[s("carousel-dot"), "full"]] },
  checkbox: {
    note: "The 18 px box keeps the small keycap corner; the card variant takes control corners.",
  },
  collapsible: { corners: [[s("collapsible-trigger"), "control"]] },
  "color-picker": {
    fieldTriggers: ['button[data-slot="color-picker"]'],
    corners: [
      ['div[data-slot="color-picker"]', "overlay"],
      ["[role=slider]", "full"],
    ],
  },
  combobox: {
    corners: [
      [s("combobox-group"), "control"],
      [s("combobox-popup"), "overlay"],
      [s("combobox-item"), "badge"],
    ],
    sizes: { sizes: allSizes, part: s("combobox-group") },
  },
  "command-palette": {
    corners: [
      [s("command-palette"), "overlay"],
      [s("command-palette-item"), "badge"],
    ],
    focusExceptions: [
      [
        "[role=combobox]",
        "The search box keeps focus while the arrow keys move the highlight through the list.",
      ],
    ],
  },
  "code-block": {
    corners: [
      [s("code-block-copy"), "badge"],
      [`${s("code-block")} [role=tab]`, "badge"],
    ],
    note: "Dark in both modes with 10 px corners; Copy, tabs and Show more are 28 px, to sit inside the 38 px header.",
  },
  "context-menu": {
    corners: [
      [s("context-menu-popup"), "overlay"],
      [s("dropdown-menu-item"), "badge"],
    ],
    disabledItems: menuItems,
  },
  "copy-button": {
    corners: [[`${s("copy-button")} > button`, "badge"]],
    note: "Sized 28 and 32 px, to sit inside code blocks rather than beside controls.",
  },
  "date-picker": {
    corners: [[s("date-picker-popup"), "overlay"]],
    disabledItems: s("calendar-day"),
    sizes: { sizes: allSizes, part: s("date-picker") },
  },
  "date-range-picker": {
    corners: [[s("date-range-picker-popup"), "overlay"]],
    disabledItems: s("calendar-day"),
    sizes: { sizes: allSizes, part: s("date-range-picker") },
  },
  dialog: {
    corners: [
      [s("dialog-content"), "overlay"],
      [s("button"), "control"],
    ],
  },
  direction: { note: "Sets the reading direction for what it wraps; nothing of its own to draw." },
  drawer: {
    corners: [
      [s("drawer-content"), "overlay"],
      [`${s("drawer-handle")} > span`, "full"],
    ],
  },
  "dropdown-menu": {
    corners: [
      [s("dropdown-menu-popup"), "overlay"],
      [s("dropdown-menu-item"), "badge"],
    ],
    disabledItems: menuItems,
  },
  "empty-state": { corners: [[s("empty-state-icon"), "control"]] },
  field: { note: "Wraps a control, which keeps its own corners and focus." },
  "file-upload": { corners: [[`${s("file-upload")} .border-dashed`, "card"]] },
  "hover-card": { corners: [[s("hover-card-content"), "overlay"]] },
  icon: { note: "A drawing in the text colour: no corners, focus or sizes of its own." },
  illustration: {
    note: "A picture in the theme's colours: no corners, focus or sizes of its own.",
  },
  input: {
    corners: [[`${s("input")} > input`, "control"]],
    sizes: { sizes: allSizes, part: s("input") },
  },
  "input-group": {
    corners: [[s("input-group"), "control"]],
    sizes: { sizes: allSizes, part: s("input-group") },
  },
  "input-otp": {
    corners: [[s("input-otp-slot"), "control"]],
    note: "Its slots are sized 40 and 48 px, to fit one character each.",
  },
  item: { corners: [[s("item"), "control"]] },
  kbd: { note: "Keycaps keep the small keycap corner." },
  label: { note: "Text only." },
  menubar: {
    corners: [
      [s("menubar-popup"), "overlay"],
      [s("menubar-trigger"), "badge"],
      [s("dropdown-menu-item"), "badge"],
    ],
    disabledItems: menuItems,
  },
  meter: { corners: [[s("meter-indicator"), "full"]] },
  "native-select": {
    corners: [[s("native-select-control"), "control"]],
    sizes: { sizes: allSizes, part: s("native-select-control") },
  },
  "navigation-menu": {
    corners: [
      [s("navigation-menu-trigger"), "control"],
      [`:has(> * > ${s("navigation-menu-panel")})`, "overlay"],
    ],
  },
  "number-field": {
    corners: [[`${s("number-field")} [role=group]`, "control"]],
    disabledItems: `${s("number-field")} button`,
    sizes: { sizes: allSizes, part: s("number-field") },
  },
  pagination: { corners: [["[data-slot=pagination] a, [data-slot=pagination] button", "control"]] },
  "phone-input": {
    corners: [[`${s("phone-input")} > div:first-of-type`, "control"]],
    sizes: { sizes: allSizes, part: s("phone-input") },
    focusExceptions: [
      [
        "[aria-label=Countries] [role=combobox]",
        "The search box keeps focus while the arrow keys move the highlight through the list.",
      ],
    ],
  },
  placeholder: { note: "A test item for the registry build; it never ships." },
  popover: { corners: [[s("popover-content"), "overlay"]] },
  progress: { corners: [[s("progress-indicator"), "full"]] },
  "prompt-input": {
    corners: [
      [`${s("prompt-input-toolbar")} [data-prompt-send]`, "full"],
      [`${s("prompt-input-toolbar")} [data-prompt-model]`, "control"],
    ],
    focusExceptions: [
      [
        `${s("prompt-input")} ${s("textarea")}`,
        "The text area draws no box: the prompt input around it shows the ring edge and halo.",
      ],
    ],
    disabledExceptions: [
      [
        `${s("prompt-input")} ${s("textarea")}`,
        "The whole prompt input dims to 50%, so the text area inside it does not dim again.",
      ],
    ],
    note: "A field with 16 px corners; its icon buttons are 28 px and Send is a 32 px circle.",
  },
  questionnaire: { corners: [[s("questionnaire"), "card"]] },
  "radio-group": { corners: [["[role=radio]", "full"]] },
  rating: {
    corners: [[`${s("rating")}:not([data-readonly])`, "badge"]],
    focusExceptions: [
      [
        s("rating-radio"),
        "Each star is a clear radio over the drawing; the ring wraps the whole group instead.",
      ],
    ],
    note: "Stars are 16, 20 and 24 px, not control heights.",
  },
  "recurrence-editor": {
    corners: [[s("recurrence-editor"), "card"]],
    disabledItems: `${s("number-field")} button`,
  },
  resizable: {
    corners: [[s("resizable-handle"), "full"]],
    focusExceptions: [
      [
        s("resizable-handle"),
        "A 1 px handle: its line and grip turn accent on focus instead of a ring around the line.",
      ],
    ],
  },
  "scroll-area": {
    corners: [[`${s("scroll-area-scrollbar")} > div`, "full"]],
    focusExceptions: [
      [
        s("scroll-area-viewport"),
        "A scroll region clips what sits outside it, so its ring is drawn inside the edge.",
      ],
    ],
  },
  "segmented-control": {
    corners: [
      [s("segmented-control"), "control"],
      [s("segmented-control-option"), "badge"],
    ],
    note: "Sized 28 and 32 px, as a compact switch between views.",
  },
  select: {
    corners: [
      [s("select-trigger"), "control"],
      [s("select-popup"), "overlay"],
      [s("select-item"), "badge"],
    ],
    sizes: { sizes: allSizes, part: s("select-trigger") },
    disabledItems: "[role=option]",
  },
  separator: { note: "A 1 px line." },
  sheet: { note: "Fills one edge of the screen, so it has no corners." },
  sidebar: {
    corners: [[`${s("sidebar-item")} > a, ${s("sidebar-item")} > button`, "control"]],
  },
  skeleton: { note: "Takes the shape of the content it stands in for." },
  slider: {
    corners: [
      [`${s("slider")} :has(> input[type=range]), ${s("slider")} span[role=slider]`, "full"],
    ],
  },
  sortable: { corners: [[`${s("sortable-item")} > [role=button]`, "control"]] },
  spinner: { note: "A ring that turns." },
  stepper: { corners: [[s("stepper-indicator"), "full"]] },
  switch: { corners: [["[role=switch]", "full"]] },
  "bar-list": { note: "Bars drawn to scale with full ends; nothing focusable or sized." },
  chart: { note: "Draws inside the card around it; the chart and its legend rows show the ring." },
  "data-table": {
    note: "The table it draws keeps the table's corners; its controls are core items.",
  },
  "stat-card": { note: "Follows the layout style: radius-xl when flat, radius-3xl when inset." },
  table: { corners: [[`${s("table-container")}.border`, "card"]] },
  tabs: {
    corners: [[s("tabs-tab"), "badge"]],
    sizes: { sizes: ["sm", "md"], part: s("tabs-tab") },
    disabledItems: "[role=tab]",
  },
  "tags-input": {
    corners: [[s("tags-input-group"), "control"]],
    sizes: { sizes: ["sm", "md"], part: s("tags-input-group") },
  },
  textarea: { corners: [[s("textarea"), "control"]] },
  "theme-provider": { note: "Sets the mode on the page; nothing of its own to draw." },
  "time-picker": {
    corners: [
      [s("time-picker-field"), "control"],
      [s("time-picker-option"), "badge"],
    ],
    sizes: { sizes: allSizes, part: s("time-picker-field") },
  },
  "time-zone-select": {
    corners: [
      [s("time-zone-select-trigger"), "control"],
      [s("time-zone-select-popup"), "overlay"],
      [s("time-zone-select-item"), "badge"],
    ],
    sizes: { sizes: allSizes, part: s("time-zone-select-trigger") },
  },
  toast: { corners: [[s("toast"), "overlay"]] },
  toggle: {
    corners: [[s("toggle"), "control"]],
    sizes: { sizes: allSizes, part: s("toggle") },
  },
  "toggle-group": {
    corners: [
      [`${s("toggle-group")}[class*="--toggle-group-border-width"]`, "control"],
      [
        `${s("toggle-group")}[class*="--toggle-group-border-width"] > ${s("toggle-group-item")}`,
        "badge",
      ],
    ],
    sizes: { sizes: allSizes, part: s("toggle-group-item") },
  },
  toolbar: { corners: [[s("toolbar-button"), "badge"]] },
  trace: {
    corners: [
      [s("trace"), "card"],
      ["button[data-trace-row]", "control"],
      [s("trace-icon"), "badge"],
      [s("code-block-copy"), "badge"],
    ],
    note: "A card of 36 px rows; a row with detail is a disclosure button, and the detail holds code blocks.",
  },
  tooltip: {
    corners: [[s("tooltip"), "badge"]],
    note: "A one-line label: it keeps the badge corner, as drawn on the overview sheet.",
  },
  "tree-view": {
    corners: [[s("tree-view-item"), "control"]],
    disabledExceptions: [
      [
        s("tree-view-loading"),
        "The loading row stands in for children on their way: a status, not a control.",
      ],
    ],
  },
  typography: { note: "Text styles." },
  // The motion effects.
  marquee: { corners: [[s("marquee"), "control"]] },
  "number-roll": { note: "A number in running text." },
  "pulli-field": { note: "A background; the section it fills sets its corners." },
  "dawn-rays": { note: "A background; the section it fills sets its corners." },
  "powder-drift": { note: "A background; the section it fills sets its corners." },
  "beam-lines": { note: "Lines between elements; the section it fills sets its corners." },
  "sikku-weave": { note: "A background; the section it fills sets its corners." },
  "kolam-tiles": { note: "A background; the section it fills sets its corners." },
  fluid: { note: "A background; the section it fills sets its corners." },
  "zari-bands": { note: "A background; the section it fills sets its corners." },
  "pulli-relief": { note: "A background; the section it fills sets its corners." },
  "fabric-flow": { note: "A background; the section it fills sets its corners." },
  "kolam-flow": { note: "A background; the section it fills sets its corners." },
  "ember-field": { note: "A background; the section it fills sets its corners." },
  "image-ripple": { note: "Takes the corners its class gives it." },
  "image-morph": { note: "Takes the corners its class gives it." },
  "poster-twist": { note: "Its posters take the corners its radius gives them." },
  spectrum: { note: "A background; the section it fills sets its corners." },
  "light-corridor": { note: "A background; the section it fills sets its corners." },
  "glow-orb": { note: "A background; the section it fills sets its corners." },
  "scan-sweep": { note: "A background; the section it fills sets its corners." },
  "lamp-rings": { note: "A background; the section it fills sets its corners." },
  "monsoon-bolt": { note: "A background; the section it fills sets its corners." },
  "light-pour": { note: "A background; the section it fills sets its corners." },
  "relief-tiles": { note: "A background; the section it fills sets its corners." },
  "rangoli-mandala": { note: "A background; the section it fills sets its corners." },
  "kolam-border": { note: "A background; the section it fills sets its corners." },
  "star-kolam": { note: "A background; the section it fills sets its corners." },
  "pulli-network": { note: "A background; the section it fills sets its corners." },
  "petal-drift": { note: "A background; the section it fills sets its corners." },
  "diya-lights": { note: "A background; the section it fills sets its corners." },
  "rain-ripples": { note: "A background; the section it fills sets its corners." },
  "day-sky": { note: "A background; the section it fills sets its corners." },
  "loom-weave": { note: "A background; the section it fills sets its corners." },
  "block-print": { note: "A background; the section it fills sets its corners." },
  "ikat-bands": { note: "A background; the section it fills sets its corners." },
  "jali-light": { note: "A background; the section it fills sets its corners." },
  "athangudi-tiles": { note: "A background; the section it fills sets its corners." },
  "contour-lines": { note: "A background; the section it fills sets its corners." },
  "glyph-field": { note: "A background; the section it fills sets its corners." },
  "interactive-grid": { note: "A background; the section it fills sets its corners." },
  "ripple-lines": { note: "A background; the section it fills sets its corners." },
  "perspective-grid": { note: "A background; the section it fills sets its corners." },
  "isometric-cubes": { note: "A background; the section it fills sets its corners." },
  "star-streaks": { note: "A background; the section it fills sets its corners." },
  pattern: { note: "A background; the section it fills sets its corners." },
  grain: { note: "A background; the section it fills sets its corners." },
  "colour-wash": { note: "A background; the section it fills sets its corners." },
  "dawn-glow": { note: "A background; the section it fills sets its corners." },
  "glow-card": { corners: [[s("glow-card"), "card"]] },
  "tilt-card": { corners: [[`${s("tilt-card")} ${s("card")}`, "card"]] },
  "foil-card": { note: "Takes the corners its radius gives it." },
  "flip-card": { corners: [[`${s("flip-card")} ${s("card")}`, "card"]] },
  "magnify-bar": {
    note: "Its icons round their corners by their own size, and show the ring on the tile.",
  },
  "hide-on-scroll": { note: "A hook: it moves the header it is given." },
  "zoom-lens": { note: "Its corners are the ones its content is given; the lens is round." },
  "pulli-reveal": { corners: [[s("pulli-reveal"), "card"]] },
  "logo-light": { note: "It takes the shape of the logo it is given, and has no corners." },
  "pulli-trail": { note: "A layer over a section; it takes that section's corners." },
  "marquee-menu": { corners: [[`${s("marquee-menu")} a`, "control"]] },
  "menu-overlay": { note: "Its bar is fully rounded, and the open menu fills the page." },
  "nav-pill": { note: "The bar, its links and its pill are fully rounded." },
  "model-stage": { corners: [[`${s("model-stage")} [role=img]`, "card"]] },
  "kolam-3d": { corners: [[`${s("kolam-3d")} [role=img]`, "card"]] },
  "pulli-globe": { note: "A round globe; it has no corners." },
  "badge-swing": { note: "Its badge takes the corners badgeRadius gives it." },
  "particle-morph": { corners: [[`${s("particle-morph")} [role=img]`, "card"]] },
  "card-deck": { note: "Its cards keep their own corners." },
  "ring-carousel": { note: "Its cards take the corners its radius gives them." },
  "cover-rail": { note: "Its cards take the corners its radius gives them." },
  "depth-rail": { note: "Its cards take the corners its radius gives them." },
  orbit: { note: "Its tiles are round, or take corners of their own." },
  "marquee-wall": { note: "Its tiles take the corners its radius gives them." },
  "expanding-row": { note: "Its panels take the corners its radius gives them." },
  "masonry-grid": { note: "Its tiles take the corners its radius gives them." },
  "helix-gallery": { note: "Its cards take the corners its radius gives them." },
  "sphere-gallery": { note: "Its tiles take the corners its radius gives them." },
  "scroll-progress": { note: "Decoration that shows a place: it takes no clicks and no focus." },
  "sticky-reveal": { note: "Its picture takes the corners its radius gives it." },
  "scroll-cards": { note: "Its cards take the corners its radius gives them." },
  "horizontal-scroll": { note: "Its panels bring their own corners." },
  "scroll-grow": { note: "Its frame takes the corners startRadius and endRadius give it." },
  "scroll-tilt": { note: "Its panel takes the corners its radius gives it." },
  "card-shuffle": { note: "Its cards keep their own corners." },
  "edge-trace": { corners: [['[data-card="edge-trace"]', "card"]] },
  "edge-glow": { corners: [['[data-card="edge-glow"]', "card"]] },
  "focus-grid": { note: "Its cards keep their own corners." },
  "side-hover": { corners: [['[data-card="side-hover"]', "card"]] },
  "card-to-dialog": { corners: [['[data-card="card-to-dialog"]', "card"]] },
  "card-peel": { corners: [[s("card-peel"), "card"]] },
  "folder-open": { note: "A folder with a tab; its papers are cards." },
  "text-shimmer": { note: "Text." },
  typewriter: { note: "Text." },
  "split-reveal": { note: "Text." },
  "scroll-text-reveal": { note: "Text." },
  "focus-text": { note: "Text." },
  "text-decode": { note: "Text." },
  "word-cycle": { note: "Text." },
  "flap-board": { note: "Flaps whose corners follow the text size." },
  "colour-flow-text": { note: "Text." },
  "text-trace": { note: "Text." },
  "kolam-underline": { note: "Text." },
  "text-ring": { note: "Text." },
  "text-along-path": { note: "Text." },
  "layered-text": { note: "Text." },
  "variable-text": { note: "Text." },
  "text-drop": { note: "Text." },
  "kolam-check": { note: "A line drawing that announces a status." },
  "kolam-pattern": { note: "A decorative line drawing." },
  "kolam-spinner": { note: "A line drawing that turns." },
  "rangoli-bloom": { note: "A drawing over its content; its petals have no corners." },
  "petal-burst": { note: "Petals over its content, gone after a burst." },
  "hold-to-confirm": { corners: [[s("button"), "control"]] },
  "swipe-actions": { note: "A list row; the list it sits in sets its corners." },
  "slide-to-confirm": {
    note: "A track whose corners follow its radius prop; the handle sits inside them.",
  },
  "kolam-status": { note: "A line drawing that announces a status." },
  "pulli-loader": { note: "Round dots that announce loading." },
  "undo-action": { corners: [[s("undo-action"), "card"]] },
  "icon-toggle": { note: "A toggle button with an icon; it keeps the toggle's corners." },
  "send-flight": { note: "A button; it keeps the button's corners." },
  "dismiss-effect": { note: "A wrapper; what it holds keeps its own corners." },
  "wheel-picker": { note: "A list on a drum; its band takes the control corner." },
  dial: { note: "A round knob." },
  "secret-reveal": { note: "A key in a field, with the copy button's own corners." },
  "arc-input": {
    note: "A field drawn along an arc; under 640 px it is the input with its corners.",
    focusExceptions: [
      [
        `${s("arc-input")}:not([data-straight]) input`,
        "The bowed field draws its accent border and halo as strokes along the arc, not as a box shadow.",
      ],
    ],
  },
};
