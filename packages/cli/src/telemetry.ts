import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";

/** The user config file: ~/.config/kolam/config.json, or %APPDATA%\kolam\config.json on Windows. */
export function userConfigFile(
  env: Readonly<Record<string, string | undefined>> = process.env,
): string {
  if (process.platform === "win32" && env.APPDATA)
    return path.join(env.APPDATA, "kolam", "config.json");
  const base = env.XDG_CONFIG_HOME ?? path.join(env.HOME ?? homedir(), ".config");
  return path.join(base, "kolam", "config.json");
}

export interface UserConfig {
  telemetry?: boolean;
  anonymousId?: string;
}

export async function readUserConfig(
  env?: Readonly<Record<string, string | undefined>>,
): Promise<UserConfig> {
  try {
    return JSON.parse(await readFile(userConfigFile(env), "utf8")) as UserConfig;
  } catch {
    return {};
  }
}

export async function writeUserConfig(
  config: UserConfig,
  env?: Readonly<Record<string, string | undefined>>,
) {
  const file = userConfigFile(env);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(config, null, 2)}\n`);
}

/** Which environment variable turns telemetry off for this shell, if any. */
export function disabledBy(env: Readonly<Record<string, string | undefined>>): string | null {
  if (env.DO_NOT_TRACK === "1") return "DO_NOT_TRACK";
  if (env.KOLAM_TELEMETRY === "0") return "KOLAM_TELEMETRY";
  return null;
}

/** Where events go; KOLAM_TELEMETRY_URL points elsewhere for tests and self-hosting. */
const endpoint = (env: Readonly<Record<string, string | undefined>>) =>
  env.KOLAM_TELEMETRY_URL ?? "https://kolamui.com/api/cli-telemetry";

/**
 * Sends one event after a command, only when telemetry is on and the shell doesn't turn it off:
 * the command name, CLI version, duration, exit code and anonymous id, nothing else. Waits at most
 * one second, never retries, and never changes the command's output or exit code.
 */
export async function sendTelemetry(
  event: { command: string; cliVersion: string; durationMs: number; exitCode: number },
  env: Readonly<Record<string, string | undefined>> = process.env,
): Promise<void> {
  if (disabledBy(env)) return;
  const config = await readUserConfig(env);
  if (!config.telemetry || !config.anonymousId) return;
  try {
    await fetch(endpoint(env), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...event, anonymousId: config.anonymousId }),
      signal: AbortSignal.timeout(1000),
    });
  } catch {
    // Unreachable or slow: the command's result stands.
  }
}

export const newAnonymousId = () => randomUUID();
