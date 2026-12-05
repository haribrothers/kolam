import { KolamError } from "./errors";

export interface RegistryConfig {
  /** Base URL that item files live under: `<baseUrl>/<name>.json`. No trailing slash. */
  readonly baseUrl: string;
  /** Headers sent with every request to this registry. */
  readonly headers: Readonly<Record<string, string>>;
  /**
   * A URL template with `{name}` and optionally `{version}`, from kolam.json `registries`. When
   * set it replaces `<baseUrl>/<name>.json`.
   */
  readonly template?: string;
  /** Where the registry's index lives, when it isn't `<baseUrl>/index.json`. */
  readonly index?: string;
  /** How messages name the registry, such as `registries.@acme`. */
  readonly label?: string;
}

/** A `registries` entry of kolam.json: a URL template, or one with an index and headers. */
export type RegistryEntry =
  | string
  | { readonly url: string; readonly index?: string; readonly headers?: Record<string, string> };

/**
 * The registry for a scope in kolam.json. Header values may use `${ENV_VAR}`, which is read from
 * the environment here and never printed; an unset variable is a validation error.
 */
export function scopedRegistry(
  scope: string,
  entry: RegistryEntry,
  env: Readonly<Record<string, string | undefined>> = process.env,
): RegistryConfig {
  const template = typeof entry === "string" ? entry : entry.url;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (typeof entry !== "string") {
    for (const [key, value] of Object.entries(entry.headers ?? {})) {
      headers[key] = value.replace(/\$\{(\w+)\}/g, (_, name: string) => {
        const found = env[name];
        if (found === undefined) {
          throw new KolamError(
            "E_VALIDATION",
            `registries.${scope} uses \${${name}}, which isn't set in the environment.`,
            { fields: [{ path: `registries.${scope}.headers`, message: `Set ${name}.` }] },
          );
        }
        return found;
      });
    }
  }
  const index = typeof entry === "string" ? undefined : entry.index;
  const baseUrl = template.slice(0, Math.max(0, template.indexOf("{name}"))).replace(/\/+$/, "");
  return {
    baseUrl: baseUrl || template,
    headers,
    template,
    index: index ?? template.replace("{name}", "index").replace("{version}", "latest"),
    label: `registries.${scope}`,
  };
}

/** The URL of a registry's index (`index.json`). */
export function registryIndexUrl(registry: RegistryConfig): string {
  return registry.index ?? `${registry.baseUrl}/index.json`;
}

/** Kolam's own registry, used when nothing else is set. */
export const defaultRegistryUrl = "https://kolamui.com/r";

export interface ResolveRegistryOptions {
  /** A registry URL given on the command line; wins over the environment. */
  readonly url?: string | undefined;
  /** A token for that registry; wins over the environment. */
  readonly token?: string | undefined;
  readonly env?: Readonly<Record<string, string | undefined>>;
}

/**
 * Works out which registry to use: Kolam's own by default. KOLAM_REGISTRY_URL replaces the base URL
 * (testers use it to reach the password-protected staging registry) and KOLAM_REGISTRY_TOKEN
 * is sent to it as a bearer token.
 */
export function resolveRegistry(options: ResolveRegistryOptions = {}): RegistryConfig {
  const env = options.env ?? process.env;
  const override = options.url ?? env.KOLAM_REGISTRY_URL;
  const url = override ?? defaultRegistryUrl;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch (cause) {
    throw new KolamError("E_VALIDATION", `The registry URL ${url} isn't a valid URL.`, { cause });
  }
  if (parsed.protocol !== "https:" && !isLoopback(parsed)) {
    throw new KolamError(
      "E_VALIDATION",
      `The registry URL ${url} must use https (http is allowed only for localhost).`,
    );
  }
  // The token belongs to the registry the URL override points at; it never goes to Kolam's own.
  const token = override ? (options.token ?? env.KOLAM_REGISTRY_TOKEN) : undefined;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  return { baseUrl: parsed.href.replace(/\/+$/, ""), headers };
}

function isLoopback(url: URL): boolean {
  return (
    url.protocol === "http:" &&
    (url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]")
  );
}
