import { KolamError } from "./errors";

export interface RegistryConfig {
  /** Base URL that item files live under: `<baseUrl>/<name>.json`. No trailing slash. */
  readonly baseUrl: string;
  /** Headers sent with every request to this registry. */
  readonly headers: Readonly<Record<string, string>>;
}

export interface ResolveRegistryOptions {
  /** A registry URL given on the command line; wins over the environment. */
  readonly url?: string | undefined;
  /** A token for that registry; wins over the environment. */
  readonly token?: string | undefined;
  readonly env?: Readonly<Record<string, string | undefined>>;
}

/**
 * Works out which registry to use. KOLAM_REGISTRY_URL replaces the Kolam registry base URL
 * (testers use it to reach the password-protected staging registry) and KOLAM_REGISTRY_TOKEN
 * is sent to it as a bearer token.
 */
export function resolveRegistry(options: ResolveRegistryOptions = {}): RegistryConfig {
  const env = options.env ?? process.env;
  const url = options.url ?? env.KOLAM_REGISTRY_URL;
  if (!url) {
    throw new KolamError(
      "E_REGISTRY",
      "No registry URL is set. Set KOLAM_REGISTRY_URL to the registry you were given.",
    );
  }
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
  const token = options.token ?? env.KOLAM_REGISTRY_TOKEN;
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
