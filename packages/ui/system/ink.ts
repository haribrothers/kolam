// The text colour for words on any colour a project gives an effect: the theme's own text colour or
// its ground, whichever reads better there. The registry build inlines what an item uses.
import { type RefObject, useEffect, useState } from "react";

/** How bright a painted colour is, 0 to 1, as contrast is measured. */
const brightness = (pen: CanvasRenderingContext2D, color: string): number => {
  pen.clearRect(0, 0, 1, 1);
  pen.fillStyle = color;
  pen.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = [...pen.getImageData(0, 0, 1, 1).data].map((part) => {
    const share = part / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/** What each colour gets until it has been measured. */
const firstInk = (color: string) =>
  color === "var(--foreground)" ? "var(--background)" : "var(--accent-foreground)";

/** The text colour that reads best on each of `colors` where `host` sits, following the theme. */
export const useInks = (
  host: RefObject<HTMLElement | null>,
  colors: readonly string[],
): string[] => {
  const key = colors.join("|");
  const [inks, setInks] = useState<Readonly<Record<string, string>>>({});
  useEffect(() => {
    const element = host.current;
    const pen = document.createElement("canvas").getContext?.("2d", { willReadFrequently: true });
    if (!element || !pen) return;
    const measure = () => {
      const probe = document.createElement("span");
      probe.hidden = true;
      element.append(probe);
      const read = (color: string) => {
        probe.style.color = color;
        return brightness(pen, getComputedStyle(probe).color);
      };
      const [text, ground] = [read("var(--foreground)"), read("var(--background)")];
      const found = key.split("|").map((color) => {
        const under = read(color);
        const best = contrast(text, under) > contrast(ground, under) ? "foreground" : "background";
        return [color, `var(--${best})`];
      });
      probe.remove();
      setInks(Object.fromEntries(found));
    };
    measure();
    const theme = new MutationObserver(measure);
    theme.observe(document.documentElement, {
      attributes: true,
      subtree: true,
      attributeFilter: ["data-mode", "data-theme"],
    });
    const scheme = window.matchMedia?.("(prefers-color-scheme: dark)");
    scheme?.addEventListener("change", measure);
    return () => {
      theme.disconnect();
      scheme?.removeEventListener("change", measure);
    };
  }, [host, key]);
  return colors.map((color) => inks[color] ?? firstInk(color));
};
