import { readdir } from "node:fs/promises";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, kolam, project } from "./support";

afterEach(cleanup);

const tsconfig = JSON.stringify({ compilerOptions: { paths: { "@/*": ["./src/*"] } } });

describe("kolam init checks the project first", () => {
  it("names the framework, React, TypeScript, Tailwind's CSS file and the alias", async () => {
    const dir = await project("next-app");
    const run = await kolam(["init", "--yes", "--no-ai"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    const lines = run.stdout.split("\n");
    expect(lines[0]).toMatch(/^kolam \d+\.\d+\.\d+/);
    expect(lines[1]).toMatch(/^✔ Next\.js \d+ \(App Router\) · React 19 · TypeScript$/);
    expect(lines[2]).toMatch(/^✔ Tailwind CSS 4\.\d+ in src\/app\/globals\.css$/);
    expect(lines[3]).toBe("✔ Import alias @/* → ./src/*");
  });

  it("names Vite + React Router for the Vite fixture", async () => {
    const dir = await project("vite-app");
    const run = await kolam(["init", "--yes", "--no-ai"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect(run.stdout.split("\n")[1]).toMatch(/^✔ Vite \+ React Router · React 19 · TypeScript$/);
  });

  it("stops on React 18 and Tailwind 3, writing nothing", async () => {
    const dir = await project({
      "package.json": JSON.stringify({
        dependencies: { next: "^15.0.0", react: "^18.3.0" },
        devDependencies: { tailwindcss: "^3.4.0" },
      }),
      "tsconfig.json": tsconfig,
      "app/globals.css": "@tailwind base;\n",
    });
    const run = await kolam(["init", "--yes"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain(
      "✖ Kolam needs React 19 and Tailwind 4. Run kolam doctor to see what’s missing.",
    );
    expect((await readdir(dir)).sort()).toEqual(["app", "package.json", "tsconfig.json"]);
  });

  it("stops on a JavaScript project", async () => {
    const dir = await project({
      "package.json": JSON.stringify({
        dependencies: { next: "^16.0.0", react: "^19.0.0" },
        devDependencies: { tailwindcss: "^4.1.0" },
      }),
      "app/globals.css": '@import "tailwindcss";\n',
    });
    const run = await kolam(["init", "--yes"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toContain("✖ Kolam needs a TypeScript project.");
  });

  it("refuses templates in React Router framework mode, but plain init continues", async () => {
    const files = {
      "package.json": JSON.stringify({
        dependencies: { "react-router": "^7.0.0", react: "^19.0.0" },
        devDependencies: { "@react-router/dev": "^7.0.0", tailwindcss: "^4.1.0" },
      }),
      "tsconfig.json": JSON.stringify({ compilerOptions: { paths: { "~/*": ["./app/*"] } } }),
      "app/app.css": '@import "tailwindcss";\n',
    };
    const refused = await kolam(["init", "--yes", "-t", "store"], { cwd: await project(files) });
    expect(refused.exitCode).toBe(1);
    expect(refused.stdout).toContain(
      "Templates need Next.js (App Router) or Vite + React Router. React Router framework mode isn’t supported.",
    );
    const plain = await kolam(["init", "--yes", "--no-ai"], { cwd: await project(files) });
    expect(plain.exitCode).toBe(0);
    expect(plain.stdout).toMatch(/✔ React Router 7 \(framework mode\)/);
  });

  it("warns when there is no import alias and uses relative paths", async () => {
    const dir = await project({
      "package.json": JSON.stringify({
        dependencies: { next: "^16.0.0", react: "^19.0.0" },
        devDependencies: { tailwindcss: "^4.1.0" },
      }),
      "tsconfig.json": "{}",
      "app/globals.css": '@import "tailwindcss";\n',
    });
    const run = await kolam(["init", "--yes", "--no-ai"], { cwd: dir });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("! No import alias in tsconfig.json. Using ./components/ui");
    const config = JSON.parse(
      await (await import("node:fs/promises")).readFile(`${dir}/kolam.json`, "utf8"),
    );
    expect(config.aliases.ui).toBe("./components/ui");
  });

  it("stops when Tailwind's CSS file can't be found", async () => {
    const dir = await project({
      "package.json": JSON.stringify({
        dependencies: { next: "^16.0.0", react: "^19.0.0" },
        devDependencies: { tailwindcss: "^4.1.0" },
      }),
      "tsconfig.json": tsconfig,
    });
    const run = await kolam(["init", "--yes"], { cwd: dir });
    expect(run.exitCode).toBe(1);
    expect(run.stdout).toMatch(/--cwd, or create kolam\.json with tailwind\.css/);
  });
});
