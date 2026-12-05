import { KolamError } from "./errors";

export interface RegistryConfig {
  /** Base URL that item files live under: `<baseUrl>/<name>.json`. No trailing slash. */
  readonly baseUrl: string;
  /** Headers sent with every request to this registry. */
  readonly headers: Readonly<Record<string, string>>;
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
