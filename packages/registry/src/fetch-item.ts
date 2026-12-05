import { type RegistryItem, registryIndex, registryItem } from "@kolamui/schema";
import { KolamError } from "./errors";
import { fileBytes, integrity } from "./integrity";
import { type RegistryConfig, registryIndexUrl } from "./registry-config";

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
  if (registry.template) {
    const template = registry.template;
    if (template.includes("{version}")) {
      return template
        .replace("{name}", encodeURIComponent(name))
        .replace("{version}", encodeURIComponent(version ?? "latest"));
    }
    const id = version
      ? `${encodeURIComponent(name)}/${encodeURIComponent(version)}`
      : encodeURIComponent(name);
    return template.replace("{name}", id);
  }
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
  // A template with {version} has no latest file: the index says which version is the latest.
  const version =
    options.version ??
    (registry.template?.includes("{version}")
      ? await latestFromIndex(registry, name, options)
      : undefined);
  const url = itemUrl(registry, name, version);
  const response = await fetchWithRetries(url, registry, options);
  refuseAccess(registry, response.status);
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

/** E_UNAUTHENTICATED for a 401 and E_FORBIDDEN for a 403, naming the registry that answered. */
export function refuseAccess(registry: RegistryConfig, status: number): void {
  if (status === 401) {
    throw new KolamError(
      "E_UNAUTHENTICATED",
      registry.label
        ? `${registry.label} returned 401. Add a headers entry with a token, e.g. \${${tokenVariable(registry.label)}}.`
        : `The registry at ${registry.baseUrl} needs a token. Set KOLAM_REGISTRY_TOKEN.`,
    );
  }
  if (status === 403) {
    throw new KolamError(
      "E_FORBIDDEN",
      registry.label
        ? `${registry.label} returned 403. Your token can't read this item.`
        : `The registry at ${registry.baseUrl} refused the token. Check KOLAM_REGISTRY_TOKEN.`,
    );
  }
}

/** `registries.@acme` → `ACME_TOKEN`, the variable a person would set for that registry. */
export function tokenVariable(label: string): string {
  const scope = label.replace(/^registries\.@?/, "");
  return `${scope.replace(/[^a-zA-Z0-9]+/g, "_").toUpperCase()}_TOKEN`;
}

async function latestFromIndex(
  registry: RegistryConfig,
  name: string,
  options: FetchItemOptions,
): Promise<string> {
  const url = registryIndexUrl(registry);
  const response = await fetchWithRetries(url, registry, options);
  refuseAccess(registry, response.status);
  if (!response.ok) {
    throw new KolamError("E_REGISTRY", `Couldn't reach the registry at ${url}.`);
  }
  const parsed = registryIndex.safeParse(await response.json().catch(() => undefined));
  if (!parsed.success) {
    throw new KolamError("E_REGISTRY", `${url} didn't return a valid Kolam index.`);
  }
  const entry = parsed.data.items.find((item) => item.name === name);
  if (!entry) {
    throw new KolamError("E_NOT_FOUND", `We couldn't find ${name} in ${registry.label ?? url}.`);
  }
  return entry.version;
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
