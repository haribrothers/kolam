import { createHash } from "node:crypto";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

/** A commit of a fake repository: its files by path. */
export interface FakeCommit {
  files: Record<string, string>;
  /** Paths that are symbolic links. */
  symlinks?: string[];
  /** Sizes to report instead of the content's length, such as a file over 1 MB. */
  sizes?: Record<string, number>;
}

export interface FakeRepo {
  defaultBranch?: string;
  private?: boolean;
  /** Branch name → commit sha. */
  branches: Record<string, string>;
  /** Tag name → commit sha. */
  tags?: Record<string, string>;
  /** Tags that are annotated: tag name → tag object sha (pointing at the tag's commit). */
  annotated?: string[];
  commits: Record<string, FakeCommit>;
}

export interface FakeGithub {
  url: string;
  repos: Record<string, FakeRepo>;
  /** Every request: path and whether it carried an Authorization header. */
  requests: { path: string; authorization: string | undefined }[];
  /** When set, the API answers with GitHub's rate-limit response, resetting in this many seconds. */
  rateLimitedFor: number | undefined;
  /** Environment for a CLI run that sends GitHub requests here. */
  env: Record<string, string>;
  close(): Promise<void>;
}

/** A deterministic 40-character commit sha for a label, such as `sha("v1")`. */
export function sha(label: string): string {
  return createHash("sha1").update(label).digest("hex");
}

// --import takes a URL: a Windows path such as D:\... would read as a URL scheme. Encoded, it has
// no spaces to split NODE_OPTIONS on either.
const preload = new URL("./github-preload.mjs", import.meta.url).href;

/**
 * A local stand-in for GitHub's REST API (repos, git refs, tags, commits, trees) and its raw file
 * host, for public repositories. Point a CLI run at it with `env`.
 */
export async function fakeGithub(repos: Record<string, FakeRepo>): Promise<FakeGithub> {
  const requests: FakeGithub["requests"] = [];
  const state: { rateLimitedFor: number | undefined } = { rateLimitedFor: undefined };
  const server: Server = createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    requests.push({ path: url.pathname, authorization: req.headers.authorization });
    const json = (status: number, body: unknown, headers: Record<string, string> = {}) => {
      res.writeHead(status, { "content-type": "application/json", ...headers });
      res.end(JSON.stringify(body));
    };
    const parts = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);
    if (parts[0] === "api") {
      if (state.rateLimitedFor !== undefined) {
        const reset = Math.floor(Date.now() / 1000) + state.rateLimitedFor;
        return json(
          403,
          { message: "API rate limit exceeded" },
          { "x-ratelimit-remaining": "0", "x-ratelimit-reset": String(reset) },
        );
      }
      const [, , owner, name, ...rest] = parts;
      const repo = repos[`${owner}/${name}`];
      if (!repo || repo.private) return json(404, { message: "Not Found" });
      if (rest.length === 0) return json(200, { default_branch: repo.defaultBranch ?? "main" });
      if (rest[0] === "git" && rest[1] === "ref" && rest[2] === "heads") {
        const found = repo.branches[rest.slice(3).join("/")];
        return found
          ? json(200, { object: { sha: found, type: "commit" } })
          : json(404, { message: "Not Found" });
      }
      if (rest[0] === "git" && rest[1] === "ref" && rest[2] === "tags") {
        const tag = rest.slice(3).join("/");
        const found = repo.tags?.[tag];
        if (!found) return json(404, { message: "Not Found" });
        return repo.annotated?.includes(tag)
          ? json(200, { object: { sha: sha(`tag:${tag}:${found}`), type: "tag" } })
          : json(200, { object: { sha: found, type: "commit" } });
      }
      if (rest[0] === "git" && rest[1] === "tags") {
        const tag = Object.entries(repo.tags ?? {}).find(
          ([label, commit]) => sha(`tag:${label}:${commit}`) === rest[2],
        );
        return tag ? json(200, { object: { sha: tag[1] } }) : json(404, { message: "Not Found" });
      }
      if (rest[0] === "commits") {
        const found = Object.keys(repo.commits).find((commit) => commit.startsWith(rest[1] ?? "-"));
        return found ? json(200, { sha: found }) : json(422, { message: "No commit found" });
      }
      if (rest[0] === "git" && rest[1] === "trees") {
        const commit = repo.commits[rest[2] ?? ""];
        if (!commit) return json(404, { message: "Not Found" });
        const folders = new Set<string>();
        for (const file of Object.keys(commit.files)) {
          const segments = file.split("/");
          for (let i = 1; i < segments.length; i++) folders.add(segments.slice(0, i).join("/"));
        }
        return json(200, {
          tree: [
            ...[...folders].map((folder) => ({ path: folder, mode: "040000", type: "tree" })),
            ...Object.entries(commit.files).map(([file, content]) => ({
              path: file,
              mode: commit.symlinks?.includes(file) ? "120000" : "100644",
              type: "blob",
              size: commit.sizes?.[file] ?? Buffer.byteLength(content),
            })),
          ],
          truncated: false,
        });
      }
      return json(404, { message: "Not Found" });
    }
    if (parts[0] === "raw") {
      const [, owner, name, commitSha, ...file] = parts;
      const repo = repos[`${owner}/${name}`];
      const content =
        repo && !repo.private ? repo.commits[commitSha ?? ""]?.files[file.join("/")] : undefined;
      if (content === undefined) {
        res.writeHead(404);
        res.end("404: Not Found");
        return;
      }
      res.writeHead(200, { "content-type": "text/plain" });
      res.end(content);
      return;
    }
    json(404, { message: "Not Found" });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  const url = `http://127.0.0.1:${port}`;
  return {
    url,
    repos,
    requests,
    get rateLimitedFor() {
      return state.rateLimitedFor;
    },
    set rateLimitedFor(value) {
      state.rateLimitedFor = value;
    },
    env: { KOLAM_TEST_GITHUB: url, NODE_OPTIONS: `--import=${preload}` },
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}
