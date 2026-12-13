// Plain data about Kolam icon names and the packs, with no React, so the CLI and build scripts
// can read it too.

/** Every Kolam icon name. Components ask for icons by these names; each pack draws them. */
export const iconNames = [
  "home",
  "search",
  "user",
  "users",
  "calendar",
  "mail",
  "bell",
  "heart",
  "star",
  "check",
  "x",
  "plus",
  "minus",
  "arrow-right",
  "arrow-left",
  "arrow-up",
  "arrow-down",
  "chevron-down",
  "chevron-up",
  "chevron-left",
  "chevron-right",
  "download",
  "upload",
  "trash",
  "pencil",
  "lock",
  "unlock",
  "image",
  "file",
  "folder",
  "link",
  "external-link",
  "clock",
  "map-pin",
  "chart-bar",
  "message",
  "settings",
  "sparkles",
  "copy",
  "eye",
  "eye-off",
  "filter",
  "info",
  "alert-triangle",
  "alert-circle",
  "help-circle",
  "menu",
  "more-horizontal",
  "more-vertical",
  "log-in",
  "log-out",
  "refresh",
  "send",
  "share",
  "globe",
  "sun",
  "moon",
  "bookmark",
  "tag",
  "phone",
  "camera",
  "play",
  "pause",
  "grid",
  "list",
  "sliders",
  "code",
  "terminal",
  "paperclip",
  "mic",
  "undo",
  "redo",
  "cart",
  "credit-card",
  "cloud",
  "wifi-off",
  "zap",
  "flag",
  "loader",
  "git-branch",
  "palette",
  "circle-check",
  "circle-x",
  "chevrons-up-down",
  "grip-vertical",
  "panel-left",
  "pipette",
  "repeat",
  "rotate-ccw",
  "stop",
  "thumbs-up",
  "wrench",
  "circle-dashed",
  "rows",
  "pin",
] as const;

/** A Kolam icon name, such as `calendar` or `arrow-right`. */
export type KolamIconName = (typeof iconNames)[number];

/** Other words people search for, by name: "delete" finds `trash`. */
export const iconKeywords: Readonly<Record<KolamIconName, readonly string[]>> = {
  home: ["house", "start", "dashboard"],
  search: ["find", "magnifier", "look", "lookup"],
  user: ["person", "account", "profile", "avatar"],
  users: ["people", "team", "group", "members"],
  calendar: ["date", "schedule", "event", "day"],
  mail: ["email", "envelope", "inbox", "message"],
  bell: ["notification", "alert", "alarm", "reminder"],
  heart: ["like", "favourite", "favorite", "love"],
  star: ["favourite", "favorite", "rating", "bookmark"],
  check: ["done", "tick", "confirm", "ok", "success"],
  x: ["close", "cancel", "dismiss", "remove", "clear"],
  plus: ["add", "new", "create"],
  minus: ["remove", "subtract", "less"],
  "arrow-right": ["next", "forward", "go"],
  "arrow-left": ["back", "previous", "return"],
  "arrow-up": ["up", "rise", "top"],
  "arrow-down": ["down", "fall", "bottom"],
  "chevron-down": ["expand", "open", "dropdown", "caret"],
  "chevron-up": ["collapse", "close", "caret"],
  "chevron-left": ["back", "previous", "caret"],
  "chevron-right": ["next", "forward", "caret"],
  download: ["save", "export", "get"],
  upload: ["import", "send", "attach"],
  trash: ["delete", "remove", "bin", "discard"],
  pencil: ["edit", "write", "rename", "change"],
  lock: ["secure", "private", "password", "closed"],
  unlock: ["open", "public", "unsecure"],
  image: ["picture", "photo", "media"],
  file: ["document", "page", "paper"],
  folder: ["directory", "collection", "group"],
  link: ["url", "chain", "href"],
  "external-link": ["open", "new tab", "outside", "leave"],
  clock: ["time", "hour", "history", "recent"],
  "map-pin": ["location", "place", "address", "marker"],
  "chart-bar": ["graph", "analytics", "stats", "report"],
  message: ["chat", "comment", "conversation", "reply"],
  settings: ["gear", "cog", "preferences", "options"],
  sparkles: ["magic", "ai", "new", "shine"],
  copy: ["duplicate", "clone", "clipboard"],
  eye: ["view", "show", "visible", "see"],
  "eye-off": ["hide", "hidden", "invisible"],
  filter: ["funnel", "sort", "refine"],
  info: ["information", "about", "details"],
  "alert-triangle": ["warning", "caution", "danger"],
  "alert-circle": ["error", "problem", "issue"],
  "help-circle": ["question", "support", "faq"],
  menu: ["hamburger", "navigation", "bars"],
  "more-horizontal": ["ellipsis", "dots", "options", "overflow"],
  "more-vertical": ["ellipsis", "dots", "options", "kebab"],
  "log-in": ["sign in", "enter", "login"],
  "log-out": ["sign out", "exit", "logout", "leave"],
  refresh: ["reload", "sync", "retry", "update"],
  send: ["submit", "paper plane", "share"],
  share: ["send", "social", "network"],
  globe: ["world", "language", "internet", "web"],
  sun: ["light", "day", "bright", "theme"],
  moon: ["dark", "night", "theme"],
  bookmark: ["save", "keep", "later"],
  tag: ["label", "price", "category"],
  phone: ["call", "telephone", "contact"],
  camera: ["photo", "picture", "capture"],
  play: ["start", "video", "media", "run"],
  pause: ["stop", "hold", "media"],
  grid: ["layout", "tiles", "gallery", "apps"],
  list: ["items", "rows", "bullets"],
  sliders: ["adjust", "controls", "settings", "tune"],
  code: ["developer", "brackets", "source"],
  terminal: ["console", "command line", "shell", "cli"],
  paperclip: ["attachment", "attach", "file"],
  mic: ["microphone", "voice", "record", "audio"],
  undo: ["back", "revert"],
  redo: ["again", "repeat"],
  cart: ["shopping", "basket", "buy", "checkout"],
  "credit-card": ["payment", "billing", "card", "pay"],
  cloud: ["storage", "upload", "weather"],
  "wifi-off": ["offline", "disconnected", "no internet"],
  zap: ["lightning", "flash", "power", "fast"],
  flag: ["report", "mark", "country"],
  loader: ["loading", "spinner", "wait", "progress"],
  "git-branch": ["version", "fork", "branch"],
  palette: ["colour", "color", "theme", "paint"],
  "circle-check": ["success", "done", "complete", "ok", "tick"],
  "circle-x": ["error", "failed", "clear", "cancel", "close"],
  "chevrons-up-down": ["sort", "select", "unsorted", "expand"],
  "grip-vertical": ["drag", "handle", "reorder", "move"],
  "panel-left": ["sidebar", "toggle", "layout", "drawer"],
  pipette: ["eyedropper", "colour", "color", "picker", "sample"],
  repeat: ["recurring", "recurrence", "loop", "cycle"],
  "rotate-ccw": ["retry", "again", "reload", "reset"],
  stop: ["halt", "end", "square", "cancel"],
  "thumbs-up": ["like", "approve", "good", "feedback"],
  wrench: ["tool", "fix", "repair", "step"],
  "circle-dashed": ["pending", "waiting", "queued", "empty"],
  rows: ["table", "grid", "spreadsheet", "records"],
  pin: ["pushpin", "fix", "stick", "keep"],
};

/**
 * Icons that point one way along the line of text. In right-to-left pages they are mirrored,
 * so "next" still points the way the reader goes.
 */
export const directionalIcons: ReadonlySet<KolamIconName> = new Set<KolamIconName>([
  "arrow-left",
  "arrow-right",
  "chevron-left",
  "chevron-right",
  "log-in",
  "log-out",
  "send",
  "undo",
  "redo",
]);

/** The icon packs a project can use: `iconLibrary` in kolam.json. */
export const iconPackIds = [
  "lucide",
  "phosphor",
  "tabler",
  "heroicons",
  "remix",
  "hugeicons",
  "custom",
] as const;

export type IconPackId = (typeof iconPackIds)[number];

/** A ready-made pack: every pack but `custom`. */
export type BuiltInIconPackId = Exclude<IconPackId, "custom">;

export interface IconPackInfo {
  readonly id: IconPackId;
  /** The pack's name, as the docs and the CLI write it. */
  readonly label: string;
  /** What it is like, in one line. */
  readonly description: string;
  /** The npm packages a project needs for the pack, besides @kolamui/icons. */
  readonly packages: readonly string[];
  /** Whether its default drawings are lines whose width can change; false for filled shapes. */
  readonly stroke: boolean;
  /** Its styles or weights for `iconStyle` in kolam.json, the default first. */
  readonly styles: readonly string[];
}

export const iconPacks: readonly IconPackInfo[] = [
  {
    id: "lucide",
    label: "Lucide",
    description: "Clean 2 px strokes. Matches Kolam’s look out of the box.",
    packages: [],
    stroke: true,
    styles: [],
  },
  {
    id: "phosphor",
    label: "Phosphor",
    description: "Six weights from thin to fill. Friendly, rounded shapes.",
    packages: ["@phosphor-icons/react"],
    stroke: false,
    styles: ["regular", "thin", "light", "bold", "fill", "duotone"],
  },
  {
    id: "tabler",
    label: "Tabler",
    description: "Large outline set. Good for dense dashboards.",
    packages: ["@tabler/icons-react"],
    stroke: true,
    styles: [],
  },
  {
    id: "heroicons",
    label: "Heroicons",
    description: "Outline and solid. Smaller set, very consistent.",
    packages: ["@heroicons/react"],
    stroke: true,
    styles: ["outline", "solid"],
  },
  {
    id: "remix",
    label: "Remix Icon",
    description: "Line and fill pairs with sharper corners.",
    packages: ["@remixicon/react"],
    stroke: false,
    styles: ["line", "fill"],
  },
  {
    id: "hugeicons",
    label: "Hugeicons",
    description: "Very large set across many styles.",
    packages: ["@hugeicons/react", "@hugeicons/core-free-icons"],
    stroke: true,
    styles: [],
  },
  {
    id: "custom",
    label: "Your own SVGs",
    description: "A folder of icons with fallback to a pack.",
    packages: [],
    stroke: false,
    styles: [],
  },
];

/** A pack's details by id. */
export function iconPackInfo(id: IconPackId): IconPackInfo {
  return iconPacks.find((pack) => pack.id === id) as IconPackInfo;
}

/**
 * The Kolam names each ready-made pack has no drawing for. They fall back to Lucide; the adapter
 * tests keep this list and the adapters in step.
 */
export const missingIcons: Readonly<Record<BuiltInIconPackId, readonly KolamIconName[]>> = {
  lucide: [],
  phosphor: [],
  tabler: [],
  heroicons: [
    "wifi-off",
    "loader",
    "git-branch",
    "grip-vertical",
    "panel-left",
    "circle-dashed",
    "pin",
  ],
  remix: ["circle-dashed"],
  hugeicons: [],
};

/** A name worth mapping a missing icon to, for the hint `kolam icons check` prints. */
export const iconAlternatives: Readonly<Partial<Record<string, KolamIconName>>> = {
  sparkles: "star",
  "wifi-off": "cloud",
  loader: "refresh",
  "git-branch": "link",
  "grip-vertical": "more-vertical",
  "panel-left": "menu",
  "circle-dashed": "loader",
};

/** Whether a string is a Kolam icon name. */
export function isIconName(name: string): name is KolamIconName {
  return (iconNames as readonly string[]).includes(name);
}

/** `map-pin` → `MapPin`: the name of the tree-shaken export. */
export function pascalName(name: string): string {
  return name.replace(/(^|-)([a-z0-9])/g, (_, __, char: string) => char.toUpperCase());
}

/** `MapPin` → `map-pin`. */
export function kebabName(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();
}

/**
 * The names that match a search: the query's words each match the start of a word in the name
 * or its keywords, so "delete" finds `trash` and "arrow" finds every arrow.
 */
export function searchIcons(query: string, names: readonly string[] = iconNames): string[] {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...names];
  return names.filter((name) => {
    const keywords = iconKeywords[name as KolamIconName] ?? [];
    const haystack = [
      name,
      ...name.split("-"),
      ...keywords,
      ...keywords.flatMap((k) => k.split(" ")),
    ];
    return words.every((word) => haystack.some((entry) => entry.startsWith(word)));
  });
}
