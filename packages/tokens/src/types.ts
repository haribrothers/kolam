/** A value per colour mode. Tokens without a `contrast` value keep their light value in high contrast. */
export interface ModeValues {
  light: string;
  dark: string;
  contrast?: string;
}

/** A colour primitive reference such as `stone.900` or `vermilion.500`, per mode. */
export type ModeRefs = ModeValues;

export interface ContrastCheck {
  grounds: string[];
  /** Minimum contrast ratio per mode; a mode without a minimum is not checked. */
  min: Partial<Record<keyof ModeValues, number>>;
}

export interface ColorToken {
  name: string;
  /** Resolved hex (or rgba) values, kept for reading. */
  value: ModeValues;
  /** Primitive each mode points at. Tokens without a ref are written with their literal value. */
  ref?: ModeRefs;
  role: string;
  check?: ContrastCheck;
  usage: string;
}

export interface ColorMode {
  id: string;
  name: string;
  note?: string;
}

export interface ColorTokens {
  note: string;
  tokens: ColorToken[];
  primitives: {
    note: string;
    /** family -> step -> hex */
    families: Record<string, Record<string, string>>;
  };
  modes: ColorMode[];
}

export interface ThemeSeed {
  accent: string;
  neutral: string;
  primary: string;
  radius: string;
  /**
   * The theme's fonts by role: headings (display and heading type), body text and code. Without
   * a heading font, headings use the body font.
   */
  font: { heading?: string; sans: string; mono: string };
  /**
   * The Noto Devanagari and Tamil fallbacks at the end of the heading and body stacks: on unless
   * set to "off".
   */
  indic?: "on" | "off";
}

export interface BuiltInTheme {
  id: string;
  name: string;
  tier: string;
  modes: string;
  seed: ThemeSeed;
  description: string;
  values?: string;
}

export interface Themes {
  note: string;
  rule: string[];
  builtIn: BuiltInTheme[];
}

export interface TypeStyle {
  name: string;
  fontSize: string;
  lineHeight: number | string;
  fontWeight: number;
  letterSpacing?: string;
  usage: string;
  sample: string;
}

export interface TypeGroup {
  name: string;
  /** Key of `type.families`. */
  family: string;
  styles: TypeStyle[];
}

export interface Typography {
  fonts: unknown[];
  families: Record<string, string>;
  groups: TypeGroup[];
}

/** A token with one value for every mode. */
export interface StaticToken {
  name: string;
  value: string;
  usage: string;
  options?: string[];
}

/** A token whose value may differ per colour mode. */
export interface ModedToken {
  name: string;
  value: string | ModeValues;
  usage: string;
}

export interface SpringToken {
  name: string;
  value: { stiffness: number; damping: number };
  usage: string;
}

export interface StaggerToken {
  name: string;
  /** A number is read by JavaScript only and is not written as a CSS variable. */
  value: string | number;
  usage: string;
}

/** The values one motion scheme gives the duration, easing and spring tokens it sets. */
export interface MotionSchemeValues {
  usage: string;
  "duration-fast": string;
  "duration-base": string;
  "duration-slow": string;
  "duration-slower": string;
  "ease-standard": string;
  "ease-enter": string;
  "ease-exit": string;
  "spring-snappy": { stiffness: number; damping: number };
  "spring-gentle": { stiffness: number; damping: number };
  "spring-bouncy": { stiffness: number; damping: number };
  /**
   * The moment tokens the scheme sets apart from their defaults, by name without the dashes, such
   * as `{ "indicator-stretch": "0" }`. Standard sets none: its moments are the defaults.
   */
  moments?: Record<string, string>;
}

/** The five motion schemes, by name (`kolam.json` `motion.scheme`). */
export interface MotionSchemes {
  note: string;
  standard: MotionSchemeValues;
  expressive: MotionSchemeValues;
  calm: MotionSchemeValues;
  snappy: MotionSchemeValues;
  productive: MotionSchemeValues;
}

/** Radius scale for one radius setting: token name -> length. */
export type RadiusScale = Record<string, string>;

// A type alias (not an interface) so Object.entries() sees the scales' value type.
export type RadiusSettings = {
  rule: string;
  none: RadiusScale;
  sm: RadiusScale;
  md: RadiusScale;
  lg: RadiusScale;
  full: RadiusScale;
};

export interface AliasToken {
  name: string;
  /** The canonical token this name stands for. */
  to: string;
  usage: string;
}

/** A look-wide token, written with its Flat value. */
export interface LookToken {
  name: string;
  /** The Flat value: components write it as the last var() fallback, so it is never emitted. */
  value: string;
  usage: string;
}

/**
 * Look-wide tokens and the component tokens a look changes most. Components read their own token,
 * then the look-wide one, then the Flat value written in the component, so the Flat look is never
 * written as variables: a project without a look renders as before.
 */
export interface LookTokens {
  note: string;
  tokens: LookToken[];
  /** Component token groups (`button`, `field`, …): each token with what it falls back to. */
  componentTokens: { note: string } & { [group: string]: string | Record<string, string> };
}

/** What a look suggests when it is picked; the project's own settings win afterwards. */
export interface LookSuggestions {
  radius?: string;
  motionScheme?: string;
  effects?: string[];
}

/**
 * One look: token values for borders, depth, surface material, field style, feedback and control
 * type. Values may point at theme and mode tokens (`var(--foreground)`), so one look works with
 * every theme and mode. A token the look leaves out keeps the Flat value.
 */
export interface Look {
  id: string;
  name: string;
  summary: string;
  suggests: LookSuggestions;
  /** Look-wide and component tokens, with their leading `--`. */
  tokens: Record<string, string>;
  /** Values that differ in dark mode. */
  darkTokens?: Record<string, string>;
  /**
   * Colour and material tokens reset to `initial` in high contrast, with prefers-contrast: more
   * and with reduced transparency, so components fall back to the theme's solid values. Shape
   * tokens are never listed, so nothing moves when the setting changes.
   */
  solid: string[];
  /** How chrome turns more solid as the page scrolls (Glass). */
  scroll?: Record<string, string>;
  /** Floating-control values for what an app says is behind them (Glass). */
  hints?: Record<string, string | Record<string, string>>;
}

export interface Looks {
  note: string;
  items: Look[];
}

export interface Tokens {
  name: string;
  version: number;
  color: ColorTokens;
  themes: Themes;
  type: Typography;
  spacing: { tokens: StaticToken[] };
  radius: { tokens: StaticToken[]; note: string; settings: RadiusSettings };
  shadow: { note: string; tokens: ModedToken[] };
  focus: { tokens: ModedToken[] };
  size: { note: string; tokens: StaticToken[] };
  density: {
    note: string;
    default: string;
    modes: Record<string, Record<string, string>>;
    touchMin: string;
  };
  layout: { tokens: StaticToken[] };
  motion: {
    note: string;
    duration: StaticToken[];
    easing: StaticToken[];
    spring: SpringToken[];
    stagger: StaggerToken[];
    /** CSS 3D for presets and effects: the same in every scheme. */
    depth: StaticToken[];
    /** Motion schemes: values for the duration, easing and spring tokens, set together. */
    schemes: MotionSchemes;
    /** How animated components enter, exit, respond to a press, move an indicator and expand. */
    moments: { note: string; tokens: StaticToken[] };
  };
  chart: { tokens: StaticToken[] };
  zIndex: { tokens: StaticToken[] };
  opacity: { tokens: ModedToken[] };
  aliases: { note: string; tokens: AliasToken[] };
  look: LookTokens;
  looks: Looks;
}
