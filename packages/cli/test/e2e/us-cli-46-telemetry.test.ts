import { mkdtemp, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, kolam, project } from "./support";

afterEach(cleanup);

async function home() {
  return {
    XDG_CONFIG_HOME: await mkdtemp(path.join(tmpdir(), "kolam-config-")),
    APPDATA: undefined,
  };
}

async function collector() {
  const events: Record<string, unknown>[] = [];
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      events.push(JSON.parse(body));
      res.writeHead(204).end();
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  return { url: `http://127.0.0.1:${port}/api/cli-telemetry`, events, close: () => server.close() };
}

describe("kolam telemetry", () => {
  it("is off on a fresh install and sends nothing", async () => {
    const env = await home();
    const sink = await collector();
    const run = await kolam(["telemetry", "status"], {
      cwd: await project("next-app"),
      env: { ...env, KOLAM_TELEMETRY_URL: sink.url },
    });
    expect(run.stdout.split("\n")[0]).toBe("Telemetry is off. Nothing is sent.");
    expect(run.stdout).toContain(
      "Theme pull reporting: off. Turn it on with reportThemeUsage in kolam.json.",
    );
    expect(sink.events).toEqual([]);
    sink.close();
  });

  it("sends exactly five fields per command once turned on, and stops when turned off", async () => {
    const env = await home();
    const sink = await collector();
    const dir = await project("next-app");
    const on = await kolam(["telemetry", "on"], {
      cwd: dir,
      env: { ...env, KOLAM_TELEMETRY_URL: sink.url },
    });
    expect(on.stdout.trim()).toBe(
      "Telemetry is on. Each command sends: command name, CLI version, duration, exit code and an anonymous id. Turn it off with kolam telemetry off.",
    );
    const config = JSON.parse(
      await readFile(path.join(env.XDG_CONFIG_HOME, "kolam", "config.json"), "utf8"),
    );
    expect(config).toMatchObject({
      telemetry: true,
      anonymousId: expect.stringMatching(/^[0-9a-f-]{36}$/),
    });
    sink.events.length = 0;
    await kolam(["theme", "list"], { cwd: dir, env: { ...env, KOLAM_TELEMETRY_URL: sink.url } });
    expect(sink.events).toHaveLength(1);
    expect(Object.keys(sink.events[0] ?? {}).sort()).toEqual([
      "anonymousId",
      "cliVersion",
      "command",
      "durationMs",
      "exitCode",
    ]);
    expect(sink.events[0]).toMatchObject({ command: "theme list", exitCode: 0 });

    await kolam(["telemetry", "off"], { cwd: dir, env: { ...env, KOLAM_TELEMETRY_URL: sink.url } });
    const after = JSON.parse(
      await readFile(path.join(env.XDG_CONFIG_HOME, "kolam", "config.json"), "utf8"),
    );
    expect(after.anonymousId).toBeUndefined();
    sink.events.length = 0;
    await kolam(["theme", "list"], { cwd: dir, env: { ...env, KOLAM_TELEMETRY_URL: sink.url } });
    expect(sink.events).toEqual([]);
    sink.close();
  });

  it("is off for a shell with DO_NOT_TRACK or KOLAM_TELEMETRY=0", async () => {
    const env = await home();
    const sink = await collector();
    const dir = await project("next-app");
    await kolam(["telemetry", "on"], { cwd: dir, env });
    const run = await kolam(["telemetry", "status"], {
      cwd: dir,
      env: { ...env, DO_NOT_TRACK: "1", KOLAM_TELEMETRY_URL: sink.url },
    });
    expect(run.stdout.split("\n")[0]).toBe("Telemetry is off for this shell (DO_NOT_TRACK).");
    await kolam(["theme", "list"], {
      cwd: dir,
      env: { ...env, KOLAM_TELEMETRY: "0", KOLAM_TELEMETRY_URL: sink.url },
    });
    expect(sink.events).toEqual([]);
    sink.close();
  });

  it("keeps the command's output and exit code when the endpoint is unreachable", async () => {
    const env = await home();
    const dir = await project("next-app");
    await kolam(["telemetry", "on"], { cwd: dir, env });
    const run = await kolam(["theme", "list"], {
      cwd: dir,
      env: { ...env, KOLAM_TELEMETRY_URL: "http://127.0.0.1:9/x" },
    });
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("kolam");
  });
});
