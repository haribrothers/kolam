/**
 * Feature flags for the public packages and the site.
 *
 * Controls that belong to a later wave stay hidden until that wave ships. A flag is on when
 * the current wave has reached the flag's wave, or when it is switched on explicitly
 * (KOLAM_FLAGS="name,other" turns flags on, "-name" turns one off). Hosted Studio does not
 * use these flags; it has its own server-side flags.
 */

export const waves = ["W1", "W2", "W3", "W4", "W5", "W6", "W7", "W8", "W9"] as const;
export type Wave = (typeof waves)[number];

export interface FlagDefinition {
  /** The wave that turns the flag on for everyone. */
  readonly wave: Wave;
  /** What the flag hides, in product terms. */
  readonly description: string;
}

/**
 * Every flag in use. Add a flag with the wave its feature ships in; remove it once that
 * wave has shipped and the code no longer checks it.
 */
export const flags = {} as const satisfies Record<string, FlagDefinition>;

export type FlagTable = Readonly<Record<string, FlagDefinition>>;

export interface FlagContext {
  /** The wave this build or deployment has released. */
  readonly wave: Wave;
  /** Explicit overrides: names to turn on, or "-name" to turn off. */
  readonly overrides?: readonly string[];
}

const waveIndex = (wave: Wave): number => waves.indexOf(wave);

export function isWave(value: string): value is Wave {
  return (waves as readonly string[]).includes(value);
}

/** Reads the wave and overrides from KOLAM_WAVE and KOLAM_FLAGS. The wave defaults to W1. */
export function flagContextFromEnv(env: Readonly<Record<string, string | undefined>>): FlagContext {
  const rawWave = env.KOLAM_WAVE?.trim().toUpperCase() ?? "W1";
  if (!isWave(rawWave)) {
    throw new Error(`KOLAM_WAVE must be one of ${waves.join(", ")}; got "${env.KOLAM_WAVE}".`);
  }
  const overrides = (env.KOLAM_FLAGS ?? "")
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
  return { wave: rawWave, overrides };
}

export function isFlagEnabled(table: FlagTable, name: string, context: FlagContext): boolean {
  const definition = table[name];
  if (!definition) {
    throw new Error(`Unknown feature flag "${name}". Add it to the flag table first.`);
  }
  const overrides = context.overrides ?? [];
  if (overrides.includes(`-${name}`)) return false;
  if (overrides.includes(name)) return true;
  return waveIndex(context.wave) >= waveIndex(definition.wave);
}

/** Every flag that is on for the given context, for logging and for the site's build. */
export function enabledFlags(table: FlagTable, context: FlagContext): string[] {
  return Object.keys(table).filter((name) => isFlagEnabled(table, name, context));
}

/**
 * Build phases. A phase ships when its work is done and released internally (canary, staging);
 * the waves above decide when shipped phases become public. Site controls for a phase that hasn't
 * shipped stay hidden on every build.
 */
export const phases = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
export type Phase = (typeof phases)[number];

/**
 * The one place that says which phases have shipped: every phase up to and including this one.
 * Raise it in the change that ships the next phase.
 */
export const shippedPhase: Phase = 4;

/**
 * Whether Kolam UI 1.0 is out. Until then everything public is a preview, and the site says so next
 * to its logo. Turn it on in the change that releases 1.0.
 */
export const stableReleased: boolean = false;

/** The wave that makes each phase public. W3 is the stable release, which adds no phase. */
export const phaseWaves: Readonly<Record<Phase, Wave>> = {
  0: "W1",
  1: "W1",
  2: "W2",
  3: "W2",
  4: "W2",
  5: "W4",
  6: "W4",
  7: "W5",
  8: "W6",
  9: "W6",
  10: "W7",
  11: "W8",
  12: "W9",
};

export interface PhaseFlagDefinition {
  /** The phase that turns the control on once it ships. */
  readonly phase: Phase;
  /** What the flag hides, in product terms. */
  readonly description: string;
}

/** Site controls held back until their phase ships. */
export const phaseFlags = {
  motion: {
    phase: 3,
    description:
      "Motion and Effects in the site header, and the motion and effects pages in production",
  },
  icons: {
    phase: 3,
    description:
      "Icons in the site header, and the icon, illustration and avatar pages and Icon packs docs in production",
  },
  data: {
    phase: 3,
    description:
      "Data (Tables and Charts) in the site header, and the data galleries and block pages in production",
  },
  blocks: { phase: 4, description: "Blocks in the site header, footer, 404 page and search" },
  templates: { phase: 4, description: "Templates in the site header" },
  studio: { phase: 5, description: "Studio and Open Studio links in the site header and footer" },
  waitlist: { phase: 5, description: "The Studio waitlist section of the privacy policy" },
  pricing: {
    phase: 6,
    description: "Pricing links, plans, the Pro and Team licence terms and Pro tags in search",
  },
  figma: { phase: 10, description: "The Figma docs page" },
  marketplace: { phase: 11, description: "Marketplace in the site footer" },
} as const satisfies Record<string, PhaseFlagDefinition>;

export type PhaseFlag = keyof typeof phaseFlags;

export interface PhaseContext {
  /** The last phase that has shipped. */
  readonly shippedPhase: Phase;
}

export const defaultPhaseContext: PhaseContext = { shippedPhase };

export function isPhase(value: number): value is Phase {
  return (phases as readonly number[]).includes(value);
}

/**
 * Reads KOLAM_SHIPPED_PHASE, which lets a staging build or a test preview a later phase. Without
 * it the shipped phase above applies.
 */
export function phaseContextFromEnv(
  env: Readonly<Record<string, string | undefined>>,
): PhaseContext {
  const raw = env.KOLAM_SHIPPED_PHASE?.trim();
  if (!raw) return defaultPhaseContext;
  const value = Number(raw);
  if (!Number.isInteger(value) || !isPhase(value)) {
    throw new Error(`KOLAM_SHIPPED_PHASE must be a phase from 0 to 12; got "${raw}".`);
  }
  return { shippedPhase: value };
}

export function hasPhaseShipped(phase: Phase, context: PhaseContext = defaultPhaseContext) {
  return context.shippedPhase >= phase;
}

export function isPhaseFlagOn(name: PhaseFlag, context: PhaseContext = defaultPhaseContext) {
  const definition: PhaseFlagDefinition | undefined = phaseFlags[name];
  if (!definition) {
    throw new Error(`Unknown phase flag "${name}". Add it to the phase flag table first.`);
  }
  return hasPhaseShipped(definition.phase, context);
}
