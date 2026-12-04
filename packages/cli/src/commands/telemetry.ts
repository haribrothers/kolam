import { KolamError } from "@kolamui/registry";
import type { Context } from "../context";
import { readConfig } from "../project/config";
import { disabledBy, newAnonymousId, readUserConfig, writeUserConfig } from "../telemetry";

const onMessage =
  "Telemetry is on. Each command sends: command name, CLI version, duration, exit code and an anonymous id. Turn it off with kolam telemetry off.";

/** `kolam telemetry on|off|status`. Telemetry is off until this command turns it on. */
export async function telemetry(ctx: Context, _options: object, args: string[]): Promise<unknown> {
  const { out, env } = ctx;
  const [action = "status"] = args;
  const config = await readUserConfig(env);
  if (action === "on") {
    await writeUserConfig(
      { ...config, telemetry: true, anonymousId: config.anonymousId ?? newAnonymousId() },
      env,
    );
    if (!out.json) out.line(onMessage);
    return { telemetry: true };
  }
  if (action === "off") {
    const { anonymousId: _deleted, ...rest } = config;
    await writeUserConfig({ ...rest, telemetry: false }, env);
    if (!out.json) out.line("Telemetry is off. Nothing is sent.");
    return { telemetry: false };
  }
  if (action !== "status") {
    throw new KolamError("E_VALIDATION", "Use kolam telemetry on, off or status.");
  }
  const blockedBy = disabledBy(env);
  const on = Boolean(config.telemetry) && !blockedBy;
  const project = await readConfig(ctx.cwd).catch(() => null);
  const reporting = project?.config.reportThemeUsage ?? false;
  if (!out.json) {
    if (blockedBy && config.telemetry) out.line(`Telemetry is off for this shell (${blockedBy}).`);
    else out.line(on ? onMessage : "Telemetry is off. Nothing is sent.");
    out.line(
      reporting
        ? "Theme pull reporting: on for this project (reportThemeUsage in kolam.json)."
        : "Theme pull reporting: off. Turn it on with reportThemeUsage in kolam.json.",
    );
  }
  return {
    telemetry: on,
    reportThemeUsage: reporting,
    ...(blockedBy ? { disabledBy: blockedBy } : {}),
  };
}
