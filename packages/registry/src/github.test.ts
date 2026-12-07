import { describe, expect, it } from "vitest";
import { isKolamError, type KolamError } from "./errors";
import {
  GithubRegistry,
  githubRegistryName,
  parseGithubRegistry,
  parseGithubSource,
} from "./github";

const commit = "a".repeat(40);
const tagged = "b".repeat(40);
const tagObject = "c".repeat(40);

const manifest = {
  name: "acme",
  items: [
    {
      name: "data-card",
      kind: "component",
      version: "1.0.0",
      title: "Data card",
      files: ["registry/ui/*"],
    },
    {
      name: "linked",
      kind: "lib",
      version: "1.0.0",
      title: "Linked",
      files: ["registry/link/a.ts"],
    },
    {
      name: "hidden",
      kind: "lib",
      version: "0.1.0",
      status: "internal",
      title: "Hidden",
      files: ["registry/lib/h.ts"],
    },
  ],
};

/** GitHub's API and raw host for one public repository, answered from memory. */
function fakeFetch(options: { rateLimited?: boolean } = {}): typeof fetch {
  const routes: Record<string, unknown> = {
    "/repos/acme/acme-ui": { default_branch: "main" },
    "/repos/acme/acme-ui/git/ref/heads/main": { object: { sha: commit, type: "commit" } },
    "/repos/acme/acme-ui/git/ref/tags/v1.0.0": { object: { sha: tagObject, type: "tag" } },
    [`/repos/acme/acme-ui/git/tags/${tagObject}`]: { object: { sha: tagged } },
    [`/repos/acme/acme-ui/commits/${commit.slice(0, 7)}`]: { sha: commit },
    [`/repos/acme/acme-ui/git/trees/${commit}?recursive=1`]: {
      tree: [
        { path: "registry/ui/data-card.tsx", mode: "100644", type: "blob", size: 20 },
        { path: "registry/ui/.env", mode: "100644", type: "blob", size: 5 },
        { path: "registry/link", mode: "120000", type: "blob", size: 10 },
        { path: "registry/lib/h.ts", mode: "100644", type: "blob", size: 5 },
      ],
    },
  };
  const raw: Record<string, string> = {
    [`/acme/acme-ui/${commit}/kolam-registry.json`]: JSON.stringify(manifest),
    [`/acme/acme-ui/${commit}/registry/ui/data-card.tsx`]: "export const card = 1;\n",
    [`/acme/acme-ui/${commit}/registry/lib/h.ts`]: "export const h = 1;\n",
  };
  return (async (input: string | URL | Request) => {
    const url = new URL(String(input));
    if (url.hostname === "api.github.com") {
      if (options.rateLimited) {
        return new Response("{}", {
          status: 403,
          headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": "1000" },
        });
      }
      const body = routes[url.pathname + url.search];
      return body ? Response.json(body) : new Response("{}", { status: 404 });
    }
    const text = raw[url.pathname];
    return text === undefined ? new Response("404", { status: 404 }) : new Response(text);
  }) as typeof fetch;
}

async function failure(promise: Promise<unknown>): Promise<KolamError> {
  try {
    await promise;
  } catch (error) {
    if (isKolamError(error)) return error;
    throw error;
  }
  throw new Error("Expected a failure.");
}

describe("US-CLI-32", () => {
  it("parses github sources and the registry names they record", () => {
    expect(parseGithubSource("github:acme/acme-ui/data-card")).toEqual({
      owner: "acme",
      repo: "acme-ui",
      item: "data-card",
    });
    expect(parseGithubSource("github:acme/acme-ui/data-card@feature/x")?.ref).toBe("feature/x");
    expect(parseGithubSource("github:acme/data-card")).toBeUndefined();
    expect(
      githubRegistryName({ owner: "acme", repo: "acme-ui", ref: "main", explicit: false }),
    ).toBe("github:acme/acme-ui");
    expect(parseGithubRegistry("github:acme/acme-ui@v1.0.0")).toEqual({
      owner: "acme",
      repo: "acme-ui",
      ref: "v1.0.0",
    });
  });

  it("builds an item at the default branch's commit, globbing with the tree", async () => {
    const github = new GithubRegistry({ fetch: fakeFetch() });
    const at = await github.resolve("acme", "acme-ui");
    expect(at).toMatchObject({ sha: commit, ref: "main", pin: "branch", explicit: false });
    const item = await github.item(at, "data-card");
    expect(item.files.map((f) => f.path)).toEqual(["data-card.tsx"]);
    expect(item.files[0]?.content).toBe("export const card = 1;\n");
  });

  it("refuses files through symbolic links, and answers internal items like missing ones", async () => {
    const github = new GithubRegistry({ fetch: fakeFetch() });
    const at = await github.resolve("acme", "acme-ui");
    expect((await failure(github.item(at, "linked"))).message).toContain(
      "registry/link/a.ts goes through a symbolic link.",
    );
    expect((await failure(github.item(at, "hidden"))).code).toBe("E_NOT_FOUND");
    expect((await failure(github.item(at, "missing"))).message).toBe(
      "github.com/acme/acme-ui has no item called missing.",
    );
  });

  it("reports the minutes until GitHub's rate limit resets", async () => {
    const github = new GithubRegistry({
      fetch: fakeFetch({ rateLimited: true }),
      now: () => 820_000,
    });
    const error = await failure(github.resolve("acme", "acme-ui"));
    expect(error.code).toBe("E_RATE_LIMITED");
    expect(error.message).toBe(
      "GitHub's rate limit was reached. Set GITHUB_TOKEN or try again in 3 minutes.",
    );
  });
});

describe("US-CLI-33", () => {
  it("resolves annotated tags to their commit and short commits to the full sha", async () => {
    const github = new GithubRegistry({ fetch: fakeFetch() });
    expect(await github.resolve("acme", "acme-ui", "v1.0.0")).toMatchObject({
      sha: tagged,
      pin: "tag",
      explicit: true,
    });
    expect(await github.resolve("acme", "acme-ui", commit.slice(0, 7))).toMatchObject({
      sha: commit,
      pin: "commit",
    });
    expect((await failure(github.resolve("acme", "acme-ui", "v9.9.9"))).message).toBe(
      "acme/acme-ui has no branch, tag or commit called v9.9.9.",
    );
  });
});
