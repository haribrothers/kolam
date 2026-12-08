const lines = "path, line, polyline, polygon, circle, ellipse, rect";

/** A duration token in milliseconds. */
function readMilliseconds(element: Element, name: string): number | null {
  const value = getComputedStyle(element).getPropertyValue(name).trim();
  const number = Number.parseFloat(value);
  if (!Number.isFinite(number)) return null;
  return value.endsWith("ms") ? number : number * 1000;
}

/**
 * How long `trace` takes to draw lines this long on screen: a millisecond per pixel, from
 * `--duration-slower` for a short line to `--duration-trace` for a long one.
 */
export function traceDuration(length: number, shortest: number, longest: number): number {
  return Math.min(longest, Math.max(shortest, length));
}

/**
 * Sets up `trace` on the SVG lines inside an element: each line's length, and when it starts and
 * how long it takes, so together they draw as one continuous line. `duration` (ms) replaces the
 * time the length gives. Returns a function that takes the settings off again.
 */
export function measureTrace(element: HTMLElement, duration?: number): () => void {
  const shapes = [...element.querySelectorAll<SVGGeometryElement>(lines)].filter(
    (shape) => typeof shape.getTotalLength === "function",
  );
  const lengths = shapes.map((shape) => shape.getTotalLength());
  // Lengths are in the drawing's own units; the time follows the length on screen.
  const scale = shapes.map((shape) => {
    const matrix = shape.getScreenCTM?.();
    return matrix ? Math.hypot(matrix.a, matrix.b) : 1;
  });
  const onScreen = lengths.reduce((sum, length, index) => sum + length * (scale[index] ?? 1), 0);
  const total = lengths.reduce((sum, length) => sum + length, 0);
  const shortest = readMilliseconds(element, "--duration-slower");
  const longest = readMilliseconds(element, "--duration-trace");
  if (total <= 0 || shortest === null || longest === null) return () => {};
  const time = duration ?? traceDuration(onScreen, shortest, longest);
  let start = 0;
  shapes.forEach((shape, index) => {
    const length = lengths[index] ?? 0;
    shape.style.setProperty("--k-trace-length", String(length));
    shape.style.setProperty("--k-trace-delay", `${(start / total) * time}ms`);
    shape.style.setProperty("--k-trace-duration", `${(length / total) * time}ms`);
    start += length;
  });
  return () => {
    for (const shape of shapes) {
      for (const name of ["--k-trace-length", "--k-trace-delay", "--k-trace-duration"]) {
        shape.style.removeProperty(name);
      }
    }
  };
}
