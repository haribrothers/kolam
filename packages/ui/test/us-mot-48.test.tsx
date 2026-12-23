// @vitest-environment jsdom
/// <reference types="vite/client" />
import { cleanup, render } from "@testing-library/react";
import { createElement, type FunctionComponent } from "react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { GlowCard } from "../src/glow-card";
import { KolamPattern } from "../src/kolam-pattern";
import { KolamSpinner } from "../src/kolam-spinner";
import { PulliField } from "../src/pulli-field";
import { tokenColor } from "../system/color";
import { withPreset } from "../system/preset";

beforeAll(() => {
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
});
afterEach(() => cleanup());

type Props = Record<string, unknown>;
/** Every motion item, by its folder: an item added later is covered without a line here. */
const modules = import.meta.glob<Record<string, unknown>>("../src/*/index.ts", { eager: true });
const presetModules = import.meta.glob<Record<string, Record<string, Props>>>(
  "../src/*/presets.ts",
  { eager: true },
);
/** The props an item can't render without. */
const needs: Record<string, Props> = {
  "card-peel": { children: "Card" },
  "card-to-dialog": { title: "Title" },
  "flip-card": { front: "Front", back: "Back" },
  "foil-card": { name: "Name" },
  "folder-open": { label: "Folder", items: [{ id: "a", title: "Paper" }] },
  "side-hover": { children: "Image", content: "Caption" },
  "glow-card": { children: "Card" },
  marquee: { children: "Item" },
  "zoom-lens": { children: "Text" },
  "logo-light": { text: "Banyan" },
  "pulli-reveal": { src: "/hills.webp", alt: "Hills" },
  "magnify-bar": { items: [{ label: "Mail", icon: "M" }] },
  "marquee-menu": { items: [{ label: "Stays", href: "#stays" }] },
  "menu-overlay": { links: [{ label: "Stays", href: "#stays" }] },
  "nav-pill": { links: [{ label: "Stays", href: "#stays" }] },
  "number-roll": { value: 12840 },
  "text-shimmer": { children: "Text" },
  typewriter: { text: "Text" },
  "split-reveal": { text: "Text" },
  "scroll-text-reveal": { children: "Text" },
  "focus-text": { text: "Text" },
  "text-decode": { text: "Text" },
  "word-cycle": { words: ["One", "Two"] },
  "flap-board": { words: ["One", "Two"] },
  "colour-flow-text": { children: "Text" },
  "text-trace": { text: "Text" },
  "kolam-underline": { children: "Text" },
  "text-ring": { text: "Text" },
  "text-along-path": { text: "Text" },
  "layered-text": { children: "Text" },
  "variable-text": { children: "Text" },
  "text-drop": { text: "Text" },
  "beam-lines": { pairs: [] },
  "image-morph": { images: [{ src: "/a.webp", alt: "A" }] },
  "poster-twist": { items: [{ src: "/a.webp", alt: "A" }] },
  "ring-carousel": { items: [{ src: "/a.webp", alt: "A" }] },
  "cover-rail": { items: [{ src: "/a.webp", alt: "A" }] },
  "depth-rail": { items: [{ src: "/a.webp", alt: "A" }] },
  orbit: { items: [{ label: "Mail" }] },
  "marquee-wall": { items: [{ src: "/a.webp", alt: "A" }] },
  "expanding-row": { items: [{ src: "/a.webp", alt: "A", title: "A" }] },
  "masonry-grid": { items: [{ src: "/a.webp", alt: "A" }] },
  "helix-gallery": { items: [{ src: "/a.webp", alt: "A" }] },
  "pulli-globe": { label: "Customers", points: [{ id: "a", lat: 9, lng: 76, label: "A" }] },
  "sphere-gallery": { images: [{ src: "/a.webp", alt: "A" }] },
  "scroll-progress": {},
  "sticky-reveal": { steps: [{ title: "One", src: "/a.webp", alt: "A" }] },
  "scroll-cards": { children: "Card" },
  "horizontal-scroll": { children: "Panel" },
  "scroll-grow": { children: "Video" },
  "scroll-tilt": { children: "Screenshot" },
  "secret-reveal": { value: "sk_test_1234" },
  "swipe-actions": { actions: [{ label: "Archive", onSelect: () => {} }] },
  "wheel-picker": { options: ["Mon", "Tue", "Wed"] },
  "model-stage": { src: "/a.glb", alt: "A" },
  "badge-swing": { name: "Name" },
};
/** Components whose name isn't their folder's in plain capitals. */
const spelled: Record<string, string> = { "kolam-3d": "Kolam3D" };
/** Items that are hooks, not components. */
const hooks = ["hide-on-scroll"];
const items = Object.entries(presetModules)
  .map(([file, exported]) => {
    const name = file.split("/")[2] as string;
    const component =
      spelled[name] ?? name.replace(/(^|-)(\w)/g, (_match, _dash, letter) => letter.toUpperCase());
    return [
      name,
      modules[`../src/${name}/index.ts`]?.[component] as FunctionComponent<Props>,
      Object.values(exported)[0] as Record<string, Props>,
      needs[name] ?? {},
    ] as const;
    // A hook renders nothing of its own; its tests cover its presets.
  })
  .filter(([name]) => !hooks.includes(name));

/** The item's markup, without React's generated ids. */
const html = (item: FunctionComponent<Props>, props: Props) => {
  const { container, unmount } = render(createElement(item, props));
  const markup = container.innerHTML.replace(/_r_\w+_/g, "id");
  unmount();
  return markup;
};

describe("US-MOT-48 the preset prop", () => {
  it.each(items)(
    "%s renders each preset as its values written out",
    (_name, item, presets, own) => {
      for (const [preset, values] of Object.entries(presets)) {
        const named = html(item, { ...own, preset });
        expect(named, preset).toBe(html(item, { ...own, ...values }));
        expect(named, preset).not.toMatch(/\spreset=/);
      }
      // The first preset is the defaults.
      expect(html(item, { ...own, preset: Object.keys(presets)[0] })).toBe(html(item, own));
    },
  );

  it("lets a prop of its own win over the preset, and an undefined one leave it", () => {
    const presets = { plain: {}, loud: { size: 3, tone: "red" } };
    expect(withPreset({ preset: "loud", size: 1, tone: undefined } as Props, presets)).toEqual({
      size: 1,
      tone: "red",
    });
    expect(withPreset({ preset: "gone", size: 1 } as Props, presets)).toEqual({ size: 1 });
  });

  it("takes a theme token or any CSS colour, and falls back to the accent for a missing chart colour", () => {
    expect(tokenColor("accent")).toBe("var(--accent)");
    expect(tokenColor("faint-foreground")).toBe("var(--faint-foreground)");
    expect(tokenColor("chart-2")).toBe("var(--chart-2, var(--accent))");
    expect(tokenColor("#c2410c")).toBe("#c2410c");
    expect(tokenColor("oklch(0.55 0.18 41)")).toBe("oklch(0.55 0.18 41)");
  });

  it("gives a custom colour to every colour prop", () => {
    for (const [item, props] of [
      [GlowCard, { glow: "#c2410c" }],
      [KolamPattern, { lineColor: "#c2410c" }],
      [KolamSpinner, { color: "#c2410c" }],
      [PulliField, { dotColor: "#c2410c" }],
      [PulliField, { crest: "#c2410c" }],
    ] as unknown as [FunctionComponent<Props>, Props][]) {
      expect(html(item, props)).toContain("#c2410c");
    }
  });
});
