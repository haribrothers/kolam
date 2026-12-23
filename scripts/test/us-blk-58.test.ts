import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { answerPullRequests } from "../templates/answer-pull-requests.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (file: string) => readFileSync(`${root}${file}`, "utf8");
const release = read(".github/workflows/release.yml");
const job = (name: string) => {
  const from = release.slice(release.indexOf(`\n  ${name}:\n`) + 1);
  const end = from.slice(1).search(/\n {2}[a-z][\w-]*:\n/);
  return end === -1 ? from : from.slice(0, end + 1);
};

/** A GitHub that holds these open pull requests and records what is asked of it. */
function github(open: Record<string, number[]>, broken?: string) {
  const calls: { method: string; path: string; body: unknown }[] = [];
  const request = (async (url: string, init: RequestInit) => {
    const { pathname } = new URL(url);
    const method = init.method ?? "GET";
    calls.push({ method, path: pathname, body: init.body ? JSON.parse(String(init.body)) : null });
    if (pathname === broken) return new Response("{}", { status: 403 });
    const mirror = pathname.split("/").slice(2, 4).join("/");
    return Response.json(
      method === "GET"
        ? (open[mirror] ?? []).map((number) => ({
            number,
            html_url: `https://github.com/${mirror}/pull/${number}`,
          }))
        : {},
    );
  }) as typeof fetch;
  return { calls, request };
}

const options = { main: "acme/kit", mirrors: ["acme/kit-next", "acme/kit-vite"], token: "t" };

describe("US-BLK-58 Keep starter template repositories in sync", () => {
  it("syncs a mirror only after its template built with pnpm, npm, yarn and bun", () => {
    expect(job("template-check")).toContain("pm: [pnpm, npm, yarn, bun]");
    expect(job("mirrors")).toContain("needs: template-check");
  });

  it("has a mirror for each folder in templates/, each with a key of its own", () => {
    const folders = readdirSync(`${root}templates`).sort();
    const mirrors = job("mirrors");
    const listed = [...mirrors.matchAll(/- template: (\S+)/g)].map((match) => match[1]);
    expect(listed.sort()).toEqual(folders);
    const keys = [...mirrors.matchAll(/ key: (\S+)/g)].map((match) => match[1]);
    expect(new Set(keys).size).toBe(folders.length);
  });

  it("pushes with the release's commit message, and only what changed", () => {
    expect(job("mirrors")).toContain("if: steps.sync.outputs.result == 'changed'");
    expect(job("mirrors")).toContain("github.event.head_commit.message");
  });

  it("comments on a mirror's pull request with a link to the main repository, then closes it", async () => {
    const { calls, request } = github({ "acme/kit-vite": [7] });
    expect(await answerPullRequests({ ...options, request })).toEqual([
      "https://github.com/acme/kit-vite/pull/7",
    ]);
    const [comment, close] = calls.filter((call) => call.method !== "GET");
    expect(comment?.path).toBe("/repos/acme/kit-vite/issues/7/comments");
    expect(comment?.body).toEqual({
      body: expect.stringContaining("https://github.com/acme/kit/pulls"),
    });
    expect(close).toMatchObject({
      method: "PATCH",
      path: "/repos/acme/kit-vite/pulls/7",
      body: { state: "closed" },
    });
  });

  it("goes on to the other pull requests when one can't be answered, then fails", async () => {
    const { calls, request } = github(
      { "acme/kit-next": [1, 2] },
      "/repos/acme/kit-next/issues/1/comments",
    );
    await expect(answerPullRequests({ ...options, request })).rejects.toThrow("answered 403");
    const closes = calls.filter((call) => call.method === "PATCH").map((call) => call.path);
    expect(closes).toEqual(["/repos/acme/kit-next/pulls/2"]);
  });

  it("keeps the bot and any notice of it out of the folders that are mirrored", () => {
    for (const folder of readdirSync(`${root}templates`)) {
      const files = readdirSync(`${root}templates/${folder}`, { recursive: true }).map(String);
      expect(files.filter((file) => /^\.github|read-?only|mirror/i.test(file))).toEqual([]);
      expect(read(`templates/${folder}/README.md`)).not.toMatch(/read-only copy/i);
    }
  });

  it("names the CLI's version in each starter's kolam.json", () => {
    const { version } = JSON.parse(read("packages/cli/package.json"));
    for (const folder of readdirSync(`${root}templates`)) {
      expect(JSON.parse(read(`templates/${folder}/kolam.json`)).kolam, folder).toBe(version);
    }
  });
});
