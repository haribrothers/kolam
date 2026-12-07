import { KolamError } from "@kolamui/registry";
import { freePort, startPreview } from "../author/preview";
import { loadRegistryProject } from "../author/project";
import type { Context } from "../context";

export interface DevOptions {
  port?: string;
}

export function parsePort(value: string | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new KolamError("E_VALIDATION", "--port must be a number from 1 to 65535.", {
      fields: [{ path: "port", message: "Use a number from 1 to 65535." }],
    });
  }
  return port;
}

/**
 * `kolam dev`: a local preview site showing every item in light and dark, in every size and
 * state its preview file lists, with a theme picker. Saving a file reloads its previews.
 */
export async function dev(ctx: Context, options: DevOptions): Promise<unknown> {
  const { out } = ctx;
  const project = await loadRegistryProject(ctx.cwd);
  if (!project.manifest) {
    throw new KolamError(
      "E_VALIDATION",
      "kolam-registry.json has errors. Run npx kolamui check to see them.",
    );
  }
  const wanted = parsePort(options.port, 4400);
  const port = await freePort(wanted);
  if (port !== wanted) out.warn(`Port ${wanted} is busy, so the preview uses ${port}.`);
  const server = await startPreview({
    root: project.root,
    manifest: project.manifest,
    config: project.config,
    port,
    open: ctx.interactive,
    log: (text) => process.stderr.write(text),
  });
  out.ok(`Preview at ${server.url}`);
  out.line("Saving a file reloads its previews. Press Ctrl-C to stop.");
  await new Promise<void>((resolve) => {
    const stop = () => {
      server.close().then(resolve, resolve);
    };
    process.once("SIGINT", stop);
    process.once("SIGTERM", stop);
    server.process.once("exit", () => resolve());
  });
  return { url: server.url, port };
}
