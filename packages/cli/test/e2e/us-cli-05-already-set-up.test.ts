import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, kolam, project } from "./support";

afterEach(cleanup);

describe("kolam init stops when the project is already set up", () => {
  it("writes nothing when kolam.json exists, even with --yes or an invalid file", async () => {
    for (const existing of ['{ "tailwind": { "css": "src/app/globals.css" } }\n', "", "{ nope"]) {
      const dir = await project("next-app");
      await writeFile(path.join(dir, "kolam.json"), existing);
      const before = (await readFile(path.join(dir, "src/app/globals.css"), "utf8")).replace(
        /\r\n/g,
        "\n",
      );
      for (const args of [["init"], ["init", "--yes"]]) {
        const run = await kolam(args, { cwd: dir });
        expect(run.exitCode).toBe(1);
        expect(run.stdout).toContain(
          "✖ kolam.json already exists. Run kolam doctor to check your setup.",
        );
      }
      expect(
        (await readFile(path.join(dir, "src/app/globals.css"), "utf8")).replace(/\r\n/g, "\n"),
      ).toBe(before);
      expect(await readFile(path.join(dir, "kolam.json"), "utf8")).toBe(existing);
    }
  });

  it("points to kolam add for a template", async () => {
    const dir = await project("next-app");
    await writeFile(path.join(dir, "kolam.json"), "{}\n");
    const run = await kolam(["init", "-t", "store"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      "This project is already set up. Run kolam add store to add a template.",
    );
  });

  it("reports the error in the JSON envelope", async () => {
    const dir = await project("next-app");
    await writeFile(path.join(dir, "kolam.json"), "{}\n");
    const run = await kolam(["init", "--json"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    const envelope = JSON.parse(run.stdout);
    expect(envelope).toMatchObject({
      ok: false,
      command: "init",
      error: {
        code: "E_ALREADY_SET_UP",
        message: "kolam.json already exists. Run kolam doctor to check your setup.",
      },
    });
  });
});
