import path from "node:path";
import { type RegistryItem, type RegistryManifest, registryManifest } from "@kolamui/schema";
import { checkRegistry, type SourceFiles } from "./build";
import { KolamError } from "./errors";

/** A `github:<owner>/<repo>/<item>[@<ref>]` source, taken apart. */
export interface GithubSource {
  readonly owner: string;
  readonly repo: string;
  readonly item: string;
  /** The branch, tag or commit asked for; the default branch when absent. */
  readonly ref?: string;
}

export type GithubPin = "branch" | "tag" | "commit";

/** A repository at the commit a ref resolved to. */
export interface GithubCommit {
  readonly owner: string;
  readonly repo: string;
  readonly sha: string;
  /** The branch or tag name, or the commit as it was written. */
  readonly ref: string;
  readonly pin: GithubPin;
  /** True when the ref was written in the source; false for the default branch. */
  readonly explicit: boolean;
}

export interface GithubOptions {
  readonly fetch?: typeof globalThis.fetch;
  /** Sent to the GitHub API only (raises the rate limit); never printed. */
  readonly token?: string | undefined;
  readonly apiUrl?: string;
  readonly rawUrl?: string;
  /** The clock, for the minutes until the rate limit resets. */
  readonly now?: () => number;
}

const OWNER = "[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})";
const REPO = "[A-Za-z0-9._-]+";
const ITEM = "[a-z0-9]+(?:-[a-z0-9]+)*";
const SOURCE = new RegExp(`^github:(${OWNER})/(${REPO})/(${ITEM})(?:@([^\\s@]+))?$`);

/** Files larger than this are refused: registry items are source files, not assets. */
export const GITHUB_MAX_FILE_BYTES = 1024 * 1024;

/** Parses `github:<owner>/<repo>/<item>[@<ref>]`; undefined for anything else. */
export function parseGithubSource(value: string): GithubSource | undefined {
  const match = SOURCE.exec(value);
  if (!match) return undefined;
  const [, owner, repo, item, ref] = match as unknown as [string, string, string, string, string?];
  return { owner, repo, item, ...(ref ? { ref } : {}) };
}

/** True when a reference looks like a GitHub source, even a malformed one. */
export function isGithubSource(value: string): boolean {
  return value.startsWith("github:");
}

/**
 * The registry name a GitHub install records: `github:<owner>/<repo>` for the default branch, and
 * `github:<owner>/<repo>@<ref>` when a branch, tag or commit was asked for, so later diffs and
 * updates read the same ref.
 */
export function githubRegistryName(
  commit: Pick<GithubCommit, "owner" | "repo" | "ref" | "explicit">,
) {
  return `github:${commit.owner}/${commit.repo}${commit.explicit ? `@${commit.ref}` : ""}`;
}

/** Parses a registry name written by `githubRegistryName`. */
export function parseGithubRegistry(
  value: string,
): { owner: string; repo: string; ref?: string } | undefined {
  const match = new RegExp(`^github:(${OWNER})/(${REPO})(?:@([^\\s@]+))?$`).exec(value);
  if (!match) return undefined;
  const [, owner, repo, ref] = match as unknown as [string, string, string, string?];
  return { owner, repo, ...(ref ? { ref } : {}) };
}

interface TreeEntry {
  path: string;
  mode: string;
  type: string;
  size?: number;
}

/**
 * Reads registries straight from public GitHub repositories: resolves a ref to a commit with the
 * git refs API, reads `kolam-registry.json` and the listed files at that commit, and builds items
 * with the same checks as `kolam build`. Every answer is cached for the run.
 */
export class GithubRegistry {
  private readonly fetchFn: typeof globalThis.fetch;
  private readonly apiUrl: string;
  private readonly rawUrl: string;
  private readonly now: () => number;
  private readonly token: string | undefined;
  private readonly cache = new Map<string, Promise<unknown>>();

  constructor(options: GithubOptions = {}) {
    this.fetchFn = options.fetch ?? globalThis.fetch;
    this.apiUrl = (options.apiUrl ?? "https://api.github.com").replace(/\/+$/, "");
    this.rawUrl = (options.rawUrl ?? "https://raw.githubusercontent.com").replace(/\/+$/, "");
    this.now = options.now ?? Date.now;
    this.token = options.token;
  }

  private once<T>(key: string, load: () => Promise<T>): Promise<T> {
    let found = this.cache.get(key) as Promise<T> | undefined;
    if (!found) {
      found = load();
      this.cache.set(key, found);
    }
    return found;
  }

  private async api(pathname: string): Promise<Response> {
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "kolam-cli",
    };
    if (this.token) headers.Authorization = `Bearer ${this.token}`;
    const url = `${this.apiUrl}${pathname}`;
    let response: Response;
    try {
      response = await this.fetchFn(url, { headers });
    } catch (cause) {
      throw new KolamError("E_REGISTRY", `Couldn't reach GitHub at ${this.apiUrl}.`, { cause });
    }
    if (
      (response.status === 403 || response.status === 429) &&
      response.headers.get("x-ratelimit-remaining") === "0"
    ) {
      const reset = Number(response.headers.get("x-ratelimit-reset") ?? 0) * 1000;
      const minutes = Math.max(1, Math.ceil((reset - this.now()) / 60_000));
      throw new KolamError(
        "E_RATE_LIMITED",
        `GitHub's rate limit was reached. Set GITHUB_TOKEN or try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`,
      );
    }
    if (response.status >= 500) {
      throw new KolamError("E_REGISTRY", `Couldn't reach GitHub at ${this.apiUrl}.`);
    }
    return response;
  }

  private async apiJson<T>(pathname: string): Promise<T | undefined> {
    const response = await this.api(pathname);
    if (response.status === 404 || response.status === 422) return undefined;
    if (!response.ok) return undefined;
    return (await response.json()) as T;
  }

  /** The repository's default branch; a private or missing repository is refused. */
  defaultBranch(owner: string, repo: string): Promise<string> {
    return this.once(`repo:${owner}/${repo}`, async () => {
      const response = await this.api(`/repos/${owner}/${repo}`);
      const body = response.ok
        ? ((await response.json()) as { default_branch?: string; private?: boolean })
        : undefined;
      if (!body?.default_branch || body.private) {
        throw new KolamError(
          "E_REGISTRY",
          `github.com/${owner}/${repo} isn’t public. Use a scoped registry with a token for private items.`,
        );
      }
      return body.default_branch;
    });
  }

  /** Resolves a branch, tag or commit (the default branch when absent) to a commit. */
  resolve(owner: string, repo: string, ref?: string): Promise<GithubCommit> {
    return this.once(`ref:${owner}/${repo}@${ref ?? ""}`, async () => {
      const branch = await this.defaultBranch(owner, repo);
      const base = `/repos/${owner}/${repo}`;
      const name = ref ?? branch;
      const encoded = name.split("/").map(encodeURIComponent).join("/");
      const head = await this.apiJson<{ object: { sha: string } }>(
        `${base}/git/ref/heads/${encoded}`,
      );
      if (head) {
        return { owner, repo, sha: head.object.sha, ref: name, pin: "branch", explicit: !!ref };
      }
      if (ref) {
        const tag = await this.apiJson<{ object: { sha: string; type: string } }>(
          `${base}/git/ref/tags/${encoded}`,
        );
        if (tag) {
          let sha = tag.object.sha;
          // An annotated tag points at a tag object, which points at the commit.
          if (tag.object.type === "tag") {
            const annotated = await this.apiJson<{ object: { sha: string } }>(
              `${base}/git/tags/${sha}`,
            );
            if (annotated) sha = annotated.object.sha;
          }
          return { owner, repo, sha, ref, pin: "tag", explicit: true };
        }
        if (/^[0-9a-f]{7,40}$/i.test(ref)) {
          const commit = await this.apiJson<{ sha: string }>(`${base}/commits/${ref}`);
          if (commit) return { owner, repo, sha: commit.sha, ref, pin: "commit", explicit: true };
        }
      }
      throw new KolamError(
        "E_REGISTRY",
        `${owner}/${repo} has no branch, tag or commit called ${name}.`,
      );
    });
  }

  private tree(commit: GithubCommit): Promise<Map<string, TreeEntry>> {
    return this.once(`tree:${commit.owner}/${commit.repo}@${commit.sha}`, async () => {
      const body = await this.apiJson<{ tree: TreeEntry[] }>(
        `/repos/${commit.owner}/${commit.repo}/git/trees/${commit.sha}?recursive=1`,
      );
      return new Map((body?.tree ?? []).map((entry) => [entry.path, entry]));
    });
  }

  private async raw(commit: GithubCommit, file: string): Promise<Response> {
    const url = `${this.rawUrl}/${commit.owner}/${commit.repo}/${commit.sha}/${file
      .split("/")
      .map(encodeURIComponent)
      .join("/")}`;
    try {
      return await this.fetchFn(url, { headers: { "User-Agent": "kolam-cli" } });
    } catch (cause) {
      throw new KolamError("E_REGISTRY", `Couldn't reach GitHub at ${this.rawUrl}.`, { cause });
    }
  }

  /** `kolam-registry.json` at the root of the repository at this commit. */
  manifest(commit: GithubCommit): Promise<RegistryManifest> {
    return this.once(`manifest:${commit.owner}/${commit.repo}@${commit.sha}`, async () => {
      const where = `github.com/${commit.owner}/${commit.repo}`;
      const response = await this.raw(commit, "kolam-registry.json");
      if (response.status === 404) {
        throw new KolamError(
          "E_REGISTRY",
          `Couldn’t find kolam-registry.json at the root of ${where}.`,
        );
      }
      if (!response.ok)
        throw new KolamError("E_REGISTRY", `Couldn't reach GitHub at ${this.rawUrl}.`);
      const parsed = registryManifest.safeParse(await response.json().catch(() => undefined));
      if (!parsed.success) {
        throw new KolamError("E_REGISTRY", `${where}/kolam-registry.json isn't a valid registry.`, {
          fields: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        });
      }
      return parsed.data;
    });
  }

  /** The files of the repository at this commit, as a build reads them. */
  files(commit: GithubCommit): SourceFiles {
    return {
      expand: async (pattern) => {
        if (!/[*?[\]{}]/.test(pattern)) return [pattern];
        const tree = await this.tree(commit);
        return [...tree.values()]
          .filter((entry) => entry.type === "blob" && path.posix.matchesGlob(entry.path, pattern))
          .map((entry) => entry.path)
          .sort((a, b) => a.localeCompare(b));
      },
      problem: async (file) => {
        const normalized = path.posix.normalize(file);
        if (normalized.startsWith("../") || normalized === ".." || path.posix.isAbsolute(file)) {
          return `${file} is outside the registry project.`;
        }
        const tree = await this.tree(commit);
        const segments = normalized.split("/");
        for (let i = 1; i < segments.length; i++) {
          if (tree.get(segments.slice(0, i).join("/"))?.mode === "120000") {
            return `${file} goes through a symbolic link.`;
          }
        }
        const entry = tree.get(normalized);
        if (entry?.type !== "blob") return `${file} doesn't exist.`;
        if (entry.mode === "120000") return `${file} goes through a symbolic link.`;
        if ((entry.size ?? 0) > GITHUB_MAX_FILE_BYTES) return `${file} is larger than 1 MB.`;
        return undefined;
      },
      read: (file) =>
        this.once(`raw:${commit.owner}/${commit.repo}@${commit.sha}/${file}`, async () => {
          const response = await this.raw(commit, path.posix.normalize(file));
          if (!response.ok) {
            throw new KolamError(
              "E_REGISTRY",
              `Couldn't read ${file} from github.com/${commit.owner}/${commit.repo}.`,
            );
          }
          return new Uint8Array(await response.arrayBuffer());
        }),
    };
  }

  /** Builds one item of the repository at this commit, with the same checks as `kolam build`. */
  async item(commit: GithubCommit, name: string): Promise<RegistryItem> {
    const where = `github.com/${commit.owner}/${commit.repo}`;
    const manifest = await this.manifest(commit);
    if (!manifest.items.some((item) => item.name === name)) {
      throw new KolamError("E_NOT_FOUND", `${where} has no item called ${name}.`);
    }
    const result = await checkRegistry(manifest, this.files(commit), {
      only: [name],
      externalUses: true,
    });
    const problems = result.problems.filter((problem) => !problem.item || problem.item === name);
    if (problems.length > 0) {
      throw new KolamError(
        "E_REGISTRY",
        `${name} in ${where} can't be installed: ${problems[0]?.message}`,
        { fields: problems.map((p) => ({ path: p.path ?? "", message: p.message })) },
      );
    }
    const item = result.items.find((built) => built.name === name);
    // Internal items are unreleased: they answer like a missing item.
    if (!item) throw new KolamError("E_NOT_FOUND", `${where} has no item called ${name}.`);
    return item;
  }
}
