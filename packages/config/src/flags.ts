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
