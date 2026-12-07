import { writeFile } from "node:fs/promises";
import path from "node:path";
import { type FakeCommit, type FakeGithub, fakeGithub, sha } from "@internal/testing/github";
import { kolamPieces } from "./authoring";
import { project, registry } from "./support";

/** acme/acme-ui at a commit: data-card (uses use-count-up), use-count-up and solo-card. */
export function acmeCommit(
  dataCard = 'export function DataCard() {\n  return "v1";\n}\n',
): FakeCommit {
  return {
    files: {
      "kolam-registry.json": JSON.stringify({
        name: "acme",
        items: [
          {
            name: "data-card",
            kind: "component",
            version: "1.2.0",
            title: "Data card",
            uses: ["use-count-up"],
            files: ["registry/ui/data-card.tsx"],
          },
          {
            name: "use-count-up",
            kind: "hook",
            version: "1.0.0",
            title: "Use count up",
            files: ["registry/hooks/use-count-up.ts"],
          },
          {
            name: "solo-card",
            kind: "component",
            version: "1.0.0",
            title: "Solo card",
            files: ["registry/ui/solo-card.tsx"],
          },
          {
            name: "big-card",
            kind: "component",
            version: "1.0.0",
            title: "Big card",
            files: ["registry/ui/big-card.tsx"],
          },
        ],
      }),
      "registry/ui/data-card.tsx": dataCard,
      "registry/hooks/use-count-up.ts": "export function useCountUp() {}\n",
      "registry/ui/solo-card.tsx": "export function SoloCard() {\n  return null;\n}\n",
      "registry/ui/big-card.tsx": "export const big = 1;\n",
    },
    sizes: { "registry/ui/big-card.tsx": 2 * 1024 * 1024 },
  };
}

export const first = sha("first");
export const second = sha("second");

export interface GithubSetup {
  dir: string;
  github: FakeGithub;
  env: Record<string, string>;
}

/** A Next.js app with kolam.json, a fake Kolam registry and a fake GitHub with acme/acme-ui. */
export async function githubSetup(): Promise<GithubSetup> {
  const kolamRegistry = await registry(kolamPieces);
  const github = await fakeGithub({
    "acme/acme-ui": {
      defaultBranch: "main",
      branches: { main: first },
      tags: { "v1.2.0": first },
      annotated: ["v1.2.0"],
      commits: { [first]: acmeCommit() },
    },
    "acme/empty": {
      branches: { main: sha("empty") },
      commits: { [sha("empty")]: { files: { "README.md": "# Empty\n" } } },
    },
    "acme/secret": { private: true, branches: {}, commits: {} },
  });
  const dir = await project("next-app");
  await writeFile(
    path.join(dir, "kolam.json"),
    JSON.stringify({ tailwind: { css: "src/app/globals.css" }, rsc: true }),
  );
  return {
    dir,
    github,
    env: { KOLAM_REGISTRY_URL: kolamRegistry.url, ...github.env },
  };
}

/** Moves acme/acme-ui's main branch (and optionally the v1.2.0 tag) to a new commit. */
export function pushSecondCommit(github: FakeGithub, options: { moveTag?: boolean } = {}): void {
  const repo = github.repos["acme/acme-ui"];
  if (!repo) throw new Error("No acme/acme-ui");
  repo.commits[second] = acmeCommit('export function DataCard() {\n  return "v2";\n}\n');
  repo.branches.main = second;
  if (options.moveTag && repo.tags) repo.tags["v1.2.0"] = second;
}
