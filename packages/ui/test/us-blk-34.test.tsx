import { primitiveNames } from "@internal/testing";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { accentCss, accents } from "../blocks/settings-01/accents";
import { Settings01, type Settings01Props } from "../blocks/settings-01/settings-01";
import { PrimitivesProvider } from "../src/primitives";
import { ThemeProvider, ThemeScript } from "../src/theme-provider";
import { expectUsesMatchImports } from "./blocks";

const html = document.documentElement;
let systemDark = false;
const listeners = new Set<() => void>();

beforeEach(() => {
  systemDark = false;
  listeners.clear();
  vi.stubGlobal("matchMedia", (media: string) => ({
    get matches() {
      return media === "(prefers-color-scheme: dark)" && systemDark;
    },
    media,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }));
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  for (const name of ["data-mode", "data-accent", "data-density", "data-reduced-motion"]) {
    html.removeAttribute(name);
  }
});

describe.each(primitiveNames)("US-BLK-34 Theme and accent settings (%s)", (name) => {
  const page = (props: Settings01Props = {}) => (
    <PrimitivesProvider value={name}>
      <ThemeProvider>
        <Settings01 {...props} />
      </ThemeProvider>
    </PrimitivesProvider>
  );
  const pick = (option: string) => userEvent.click(screen.getByRole("radio", { name: option }));

  it("is headed Appearance, with what it is for", () => {
    render(page());
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Appearance");
    expect(screen.getByText("Theme, colour and density for this device.")).toBeVisible();
  });

  it("has a radio group of three theme cards, named and described by its section", () => {
    render(page());
    const group = screen.getByRole("radiogroup", {
      name: "Theme",
      description: "Pick how Lumen looks on this device.",
    });
    expect(
      within(group)
        .getAllByRole("radio")
        .map((radio) => radio.closest("label")?.textContent),
    ).toEqual(["Light", "Dark", "Match system"]);
    expect(within(group).getByRole("radio", { name: "Match system" })).toBeChecked();
  });

  it("switches the page at once and stores the mode", async () => {
    render(page());
    expect(html).toHaveAttribute("data-mode", "light");
    await pick("Dark");
    expect(html).toHaveAttribute("data-mode", "dark");
    expect(localStorage.getItem("kolam-mode")).toBe("dark");
    await pick("Light");
    expect(html).toHaveAttribute("data-mode", "light");
    expect(localStorage.getItem("kolam-mode")).toBe("light");
  });

  it("follows the system as it changes, on Match system", async () => {
    render(page());
    await pick("Dark");
    await pick("Match system");
    expect(html).toHaveAttribute("data-mode", "light");
    systemDark = true;
    act(() => {
      for (const listener of listeners) listener();
    });
    expect(html).toHaveAttribute("data-mode", "dark");
  });

  it("applies a picked accent to the page, names it and stores it", async () => {
    render(page());
    const group = screen.getByRole("radiogroup", {
      name: "Accent colour",
      description: "Used for primary actions and highlights.",
    });
    expect(
      within(group)
        .getAllByRole("radio")
        .map((radio) => radio.getAttribute("aria-label")),
    ).toEqual(["Vermilion", "Teal", "Indigo", "Amber", "Kumkum", "Ink"]);
    const shown = () => document.querySelector("[data-slot=accent-name]")?.textContent;
    expect(within(group).getByRole("radio", { name: "Vermilion" })).toBeChecked();
    expect(shown()).toBe("Vermilion");
    await pick("Teal");
    expect(html).toHaveAttribute("data-accent", "teal");
    expect(localStorage.getItem("kolam-settings-01-accent")).toBe("teal");
    expect(shown()).toBe("Teal");
  });

  it("stores under another prefix with storageKey", async () => {
    render(page({ storageKey: "acme" }));
    await pick("Indigo");
    expect(localStorage.getItem("acme-accent")).toBe("indigo");
    expect(localStorage.getItem("kolam-settings-01-accent")).toBeNull();
  });

  it("comes back with the stored accent, and ignores one it doesn't have", () => {
    localStorage.setItem("kolam-settings-01-accent", "kumkum");
    const { unmount } = render(page());
    expect(screen.getByRole("radio", { name: "Kumkum" })).toBeChecked();
    expect(html).toHaveAttribute("data-accent", "kumkum");
    unmount();
    localStorage.setItem("kolam-settings-01-accent", "plaid");
    html.removeAttribute("data-accent");
    render(page());
    expect(screen.getByRole("radio", { name: "Vermilion" })).toBeChecked();
    expect(html).not.toHaveAttribute("data-accent");
  });

  it("still applies its choices where storage is blocked", async () => {
    const blocked = () => {
      throw new DOMException("Not here", "SecurityError");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);
    render(page());
    await pick("Dark");
    await pick("Teal");
    expect(html).toHaveAttribute("data-mode", "dark");
    expect(html).toHaveAttribute("data-accent", "teal");
    expect(screen.getByRole("radio", { name: "Teal" })).toBeChecked();
  });

  it("renders on the server and has no accessibility problems", async () => {
    expect(renderToString(page())).toContain("Theme, colour and density for this device.");
    const { container } = render(page());
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-BLK-34 Its accents and its first paint", () => {
  it("has one block of tokens per accent and mode", () => {
    for (const { id } of accents) {
      expect(accentCss).toContain(
        `[data-accent="${id}"][data-accent], [data-accent="${id}"] [data-mode="light"] {`,
      );
      expect(accentCss).toContain(
        `[data-accent="${id}"][data-mode="dark"], [data-accent="${id}"] [data-mode="dark"] {`,
      );
    }
    expect(accentCss.split("\n")).toHaveLength(accents.length * 2);
  });

  it("is set before the first paint by the theme script, with the same key", () => {
    localStorage.setItem("kolam-settings-01-accent", "teal");
    const { container } = render(<ThemeScript accentStorageKey="kolam-settings-01-accent" />);
    new Function(container.querySelector("script")?.textContent ?? "")();
    expect(html).toHaveAttribute("data-accent", "teal");
  });

  it("lists the components its files import", () =>
    expectUsesMatchImports("settings-01", ["settings-01.tsx", "sample-data.ts"], []));
});
