import { vi } from "vitest";

/**
 * jsdom draws nothing. This gives its canvases a 2D context that takes every call and counts them,
 * reads every pixel as `pixel`, and has no WebGL2, as a browser without it. Undone by
 * `vi.restoreAllMocks()`.
 */
export function stubCanvas(pixel: readonly number[] = [0, 0, 0, 255]) {
  const calls: Record<string, number> = {};
  const gradient = { addColorStop() {} };
  const context = new Proxy({} as Record<string, unknown>, {
    get(target, name: string) {
      if (name in target) return target[name];
      return () => {
        calls[name] = (calls[name] ?? 0) + 1;
        if (name.startsWith("create")) return gradient;
        if (name === "getImageData") return { data: pixel };
        return undefined;
      };
    },
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((kind: string) =>
    kind === "2d" ? context : null) as never);
  return calls;
}
