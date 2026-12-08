import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, kolam, project, readJson, registry, type TestItem } from "./support";

afterEach(cleanup);

const libFolder = fileURLToPath(new URL("../../../ui/lib/motion/", import.meta.url));

/** The real motion item, built from its source folder the way the Kolam registry builds it. */
async function motionItem(): Promise<TestItem> {
  const item = JSON.parse(await readFile(path.join(libFolder, "item.json"), "utf8"));
  return {
    name: item.name,
    kind: item.kind,
    version: item.version,
    status: item.status,
    packages: item.packages,
    target: item.target,
    files: {
      "registry/lib/motion.tsx": await readFile(path.join(libFolder, "motion.tsx"), "utf8"),
    },
  };
}

async function setUp(extra: Record<string, unknown> = {}) {
  const dir = await project("next-app");
  // The fixture lists @kolamui/motion so installed files type-check; this project doesn't have it.
  const manifest = await readJson(path.join(dir, "package.json"));
  delete manifest.dependencies["@kolamui/motion"];
  await writeFile(path.join(dir, "package.json"), JSON.stringify(manifest, null, 2));
  await writeFile(
    path.join(dir, "kolam.json"),
    JSON.stringify({ tailwind: { css: "src/app/globals.css" }, rsc: true, ...extra }),
  );
  return dir;
}

describe("US-MOT-01", () => {
  it("kolam add motion writes components/motion.tsx with the wrappers and installs @kolamui/motion", async () => {
    const server = await registry([await motionItem()]);
    const dir = await setUp();
    const run = await kolam(["add", "motion"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: server.url },
    });
    expect(run.exitCode).toBe(0);
    expect(run.installs).toEqual(["npm install @kolamui/motion"]);
    const file = await readFile(path.join(dir, "src/components/motion.tsx"), "utf8");
    expect(file.startsWith('"use client";')).toBe(true);
    for (const name of ["Motion", "MotionList", "MotionConfig", "useReducedMotion"]) {
      expect(file).toMatch(new RegExp(`export function ${name}\\b`));
    }
    expect(file).toContain('from "@kolamui/motion"');
    const lock = await readJson(path.join(dir, "kolam.lock"));
    expect(Object.keys(lock.items.motion.files)).toEqual(["src/components/motion.tsx"]);
  });
});

describe("US-MOT-03", () => {
  for (const setting of ["always", "never"] as const) {
    it(`writes motion.reducedMotion "${setting}" from kolam.json into the motion file`, async () => {
      const server = await registry([await motionItem()]);
      const dir = await setUp({ motion: { reducedMotion: setting } });
      const run = await kolam(["add", "motion"], {
        cwd: dir,
        env: { KOLAM_REGISTRY_URL: server.url },
      });
      expect(run.exitCode).toBe(0);
      const file = await readFile(path.join(dir, "src/components/motion.tsx"), "utf8");
      expect(file).toContain(`const projectReducedMotion: ReducedMotionSetting = "${setting}";`);
    });
  }

  it('leaves the system setting in charge when kolam.json has no motion key ("user")', async () => {
    const server = await registry([await motionItem()]);
    const dir = await setUp();
    const run = await kolam(["add", "motion"], {
      cwd: dir,
      env: { KOLAM_REGISTRY_URL: server.url },
    });
    expect(run.exitCode).toBe(0);
    const file = await readFile(path.join(dir, "src/components/motion.tsx"), "utf8");
    expect(file).toContain('const projectReducedMotion: ReducedMotionSetting = "user";');
  });
});
