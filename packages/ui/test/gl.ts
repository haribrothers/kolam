import { vi } from "vitest";

/**
 * A WebGL2 that draws nothing: every call answers, every shader compiles, and the uniforms a
 * painter sets are kept by name. A 2D canvas beside it takes every call too. Undone by
 * `vi.restoreAllMocks()`.
 */
export function recordGl() {
  const log = { draws: 0, uniforms: {} as Record<string, number[]>, sources: [] as string[] };
  const names: string[] = [];
  const gl = new Proxy(
    {},
    {
      get(_, name: string) {
        if (name === "getProgramParameter")
          return (_program: unknown, what: string) =>
            what === "ACTIVE_UNIFORMS" ? names.length : true;
        if (name === "shaderSource")
          return (_shader: unknown, source: string) => {
            log.sources.push(source);
            names.length = 0;
            for (const [, type, list] of source.matchAll(/^uniform (\w+) ([^;]+);/gm))
              for (const one of (list ?? "").split(","))
                names.push(`${type} ${one.trim().replace(/\[.*/, "")}`);
          };
        if (name === "getActiveUniform")
          return (_program: unknown, index: number) => {
            const [type, own] = (names[index] ?? "").split(" ");
            const types: Record<string, string> = {
              float: "FLOAT",
              int: "INT",
              vec2: "FLOAT_VEC2",
              vec3: "FLOAT_VEC3",
              vec4: "FLOAT_VEC4",
              sampler2D: "SAMPLER_2D",
            };
            return { name: own, type: types[type ?? ""] };
          };
        if (name === "getUniformLocation") return (_program: unknown, own: string) => own;
        if (/^uniform\d[fi]v$/.test(name))
          return (own: string, value: number[]) => {
            log.uniforms[own] = [...value];
          };
        if (name === "drawArrays") return () => void log.draws++;
        if (name === "isContextLost") return () => false;
        // Constants answer with their own name, methods with something to hold on to.
        return /^[A-Z0-9_]+$/.test(name) ? name : () => ({});
      },
    },
  );
  const pen = new Proxy({} as Record<string, unknown>, {
    get: (target, name: string) =>
      name in target ? target[name] : () => ({ width: 10, addColorStop() {} }),
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((kind: string) =>
    kind === "2d" ? pen : gl) as never);
  return log;
}
