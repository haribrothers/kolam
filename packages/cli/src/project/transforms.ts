import type { KolamJson } from "@kolamui/schema";

const clientApis =
  /\buse(?:State|Effect|LayoutEffect|InsertionEffect|Reducer|Ref|Context|Callback|Memo|Id|Transition|DeferredValue|SyncExternalStore|ImperativeHandle|Optimistic|ActionState)\b|\bon[A-Z]\w*=|\bcreateContext\(|\bwindow\.|\bdocument\.|\blocalStorage\b/;
const directive = /^\s*["']use client["'];?[ \t]*\r?\n/;

/**
 * The `"use client"` transform: with `rsc` true, a file that uses client-only APIs starts with
 * the directive; with `rsc` false (Vite, React Router), no file has it.
 */
export function applyUseClient(source: string, config: Pick<KolamJson, "rsc">): string {
  const has = directive.test(source);
  if (config.rsc === false)
    return has ? source.replace(directive, "").replace(/^\s*\n/, "") : source;
  if (config.rsc === true && !has && clientApis.test(source)) return `"use client";\n\n${source}`;
  return source;
}

const projectReducedMotion =
  /^(const projectReducedMotion: ReducedMotionSetting = )"(?:user|always|never)";$/m;

/**
 * The reduced-motion transform: the motion file's project setting becomes `motion.reducedMotion`
 * from kolam.json ("user" when it isn't set).
 */
export function applyReducedMotion(source: string, config: Pick<KolamJson, "motion">): string {
  const setting = config.motion?.reducedMotion ?? "user";
  return source.replace(projectReducedMotion, `$1"${setting}";`);
}
