import { type RegistryItem, registryItem } from "@kolamui/schema";
import { KolamError } from "./errors";
import { fileBytes, integrity } from "./integrity";
import type { RegistryConfig } from "./registry-config";

export interface FetchItemOptions {
  /** Fetch an exact version (`<name>/<version>.json`) instead of the latest. */
  readonly version?: string | undefined;
  /** How many times to retry network failures and 5xx responses. */
  readonly retries?: number;
  readonly fetch?: typeof globalThis.fetch;
  /** Delay before each retry, in milliseconds. */
  readonly retryDelayMs?: number;
}

export function itemUrl(registry: RegistryConfig, name: string, version?: string): string {
  const path = version
    ? `${encodeURIComponent(name)}/${encodeURIComponent(version)}`
    : encodeURIComponent(name);
  return `${registry.baseUrl}/${path}.json`;
}

/** Fetches a built item, checks it against the schema and verifies every file's sha256. */
export async function fetchItem(
  registry: RegistryConfig,
  name: string,
  options: FetchItemOptions = {},
): Promise<RegistryItem> {
  const url = itemUrl(registry, name, options.version);
  const response = await fetchWithRetries(url, registry, options);
  if (response.status === 401) {
    throw new KolamError(
      "E_UNAUTHENTICATED",
      `The registry at ${registry.baseUrl} needs a token. Set KOLAM_REGISTRY_TOKEN and try again.`,
    );
  }
  if (response.status === 403) {
    throw new KolamError(
      "E_FORBIDDEN",
      `The registry at ${registry.baseUrl} refused the token. Check KOLAM_REGISTRY_TOKEN.`,
    );
  }
  if (response.status === 404) {
    throw new KolamError("E_NOT_FOUND", `We couldn't find ${name} in ${registry.baseUrl}.`);
  }
  if (!response.ok) {
    throw new KolamError("E_REGISTRY", `Couldn't reach the registry at ${registry.baseUrl}.`);
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch (cause) {
    throw new KolamError("E_REGISTRY", `${url} didn't return a valid Kolam item.`, { cause });
  }
  const parsed = registryItem.safeParse(body);
  if (!parsed.success) {
    throw new KolamError("E_REGISTRY", `${url} didn't return a valid Kolam item.`, {
      fields: parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
  }
  verifyItem(parsed.data);
  return parsed.data;
}

/** Throws E_INTEGRITY when any file's content doesn't match its sha256. */
export function verifyItem(item: RegistryItem): void {
  const files = [
    ...item.files,
    ...Object.values(item.variants ?? {}).flatMap((variant) => variant?.files ?? []),
  ];
  for (const file of files) {
    if (integrity(fileBytes(file.content, file.encoding)) !== file.sha256) {
      throw new KolamError(
        "E_INTEGRITY",
        `${item.name} failed its integrity check. Nothing was written.`,
      );
    }
  }
}

async function fetchWithRetries(
  url: string,
  registry: RegistryConfig,
  options: FetchItemOptions,
): Promise<Response> {
  const doFetch = options.fetch ?? globalThis.fetch;
  const retries = options.retries ?? 2;
  const delay = options.retryDelayMs ?? 250;
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, delay * attempt));
    try {
      const response = await doFetch(url, { headers: registry.headers });
      if (response.status < 500) return response;
      lastError = new Error(`HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
    }
  }
  throw new KolamError("E_REGISTRY", `Couldn't reach the registry at ${registry.baseUrl}.`, {
    cause: lastError,
  });
}
