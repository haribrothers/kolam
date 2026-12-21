import type { MotionSchemeValues, Tokens } from "./types";

/** The motion schemes, in the order they are offered. `standard` is the default. */
export const motionSchemes = ["standard", "expressive", "calm", "snappy", "productive"] as const;
export type MotionScheme = (typeof motionSchemes)[number];

export function isMotionScheme(value: unknown): value is MotionScheme {
  return typeof value === "string" && (motionSchemes as readonly string[]).includes(value);
}

/** A scheme's values; throws for a name that isn't one of the schemes. */
export function motionSchemeValues(tokens: Tokens, scheme: MotionScheme): MotionSchemeValues {
  const values = isMotionScheme(scheme) ? tokens.motion.schemes[scheme] : undefined;
  if (!values) {
    throw new Error(`Unknown motion scheme "${scheme}". Use one of ${motionSchemes.join(", ")}.`);
  }
  return values;
}

/**
 * The tokens with a scheme's durations, easings and springs in place of the defaults. Only the
 * tokens a scheme sets change: the instant, tick, page, trace and loop durations, `ease-in-out`,
 * the stagger and depth values and every reduced-motion rule stay as they are. `standard` returns
 * the tokens unchanged, so its output is the same as no scheme at all. A scheme that sets moments
 * of its own (`moments`) changes those moment tokens too.
 */
export function withMotionScheme(tokens: Tokens, scheme: MotionScheme): Tokens {
  if (scheme === "standard") return tokens;
  const values = motionSchemeValues(tokens, scheme) as unknown as Record<string, unknown>;
  const pick = <T extends { name: string; value: unknown }>(token: T): T =>
    token.name in values ? { ...token, value: values[token.name] } : token;
  const moments = (values.moments ?? {}) as Record<string, string>;
  return {
    ...tokens,
    motion: {
      ...tokens.motion,
      duration: tokens.motion.duration.map(pick),
      easing: tokens.motion.easing.map(pick),
      spring: tokens.motion.spring.map(pick),
      moments: {
        ...tokens.motion.moments,
        tokens: tokens.motion.moments.tokens.map((token) =>
          token.name in moments ? { ...token, value: moments[token.name] as string } : token,
        ),
      },
    },
  };
}

/**
 * The CSS declarations that apply a scheme inside one element, such as a preview: the scheme's
 * durations, easings and springs, the moment tokens whose defaults refer to them, which have to
 * be declared again there to pick up the scheme's values, and every moment some scheme sets, with
 * this scheme's value, so a preview of one scheme inside another shows its own.
 */
export function motionSchemeDeclarations(
  tokens: Tokens,
  scheme: MotionScheme,
): Record<string, string> {
  const values = motionSchemeValues(tokens, scheme);
  const out: Record<string, string> = {};
  for (const [name, value] of Object.entries(values)) {
    if (name === "usage" || name === "moments") continue;
    out[`--${name}`] = typeof value === "string" ? value : `${value.stiffness} ${value.damping}`;
  }
  const own = values.moments ?? {};
  const set = new Set(
    motionSchemes.flatMap((name) => Object.keys(tokens.motion.schemes[name].moments ?? {})),
  );
  for (const moment of tokens.motion.moments.tokens) {
    const value = own[moment.name] ?? moment.value;
    if (moment.value.includes("var(") || set.has(moment.name)) out[`--${moment.name}`] = value;
  }
  return out;
}
