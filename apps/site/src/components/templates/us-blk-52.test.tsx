// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RegistryItem } from "@/lib/registry-items";
import { galleryTemplates } from "@/lib/templates";
import { TemplatesBrowser } from "./templates-browser";

let search = "";
vi.mock("next/navigation", () => ({
  usePathname: () => "/templates",
  useSearchParams: () => new URLSearchParams(search),
}));

const item = (name: string, title: string, category: string, status = "stable") =>
  ({
    name,
    kind: "template",
    title,
    summary: `What ${title} holds.`,
    version: "0.1.0",
    status,
    meta: {
      category,
      stack: ["Next.js", "Vite", "Tailwind 4"],
      thumbnail: `/thumbnails/templates/${name}.svg`,
    },
  }) as unknown as RegistryItem;

const items = [
  item("dashboard", "Analytics dashboard", "dashboards"),
  item("store", "Storefront", "commerce", "preview"),
];
const cards = galleryTemplates(items);
const withStarters = galleryTemplates(items, true);

const writeText = vi.fn<(text: string) => Promise<void>>();
let behind: string[] = [];

beforeEach(() => {
  vi.useFakeTimers();
  search = "";
  behind = [];
  writeText.mockReset().mockResolvedValue(undefined);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("fetch", async () => Response.json({ behind }));
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  window.history.replaceState(null, "", "/templates");
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const show = (shown = cards) => act(async () => void render(<TemplatesBrowser cards={shown} />));
const press = (name: string) =>
  act(async () => void fireEvent.click(screen.getByRole("button", { name })));
const titles = () => screen.getAllByRole("heading", { level: 2 }).map((node) => node.textContent);
const card = (title: string) => {
  const found = screen.getByRole("heading", { name: title }).closest("[data-template]");
  if (!(found instanceof HTMLElement)) throw new Error(`No card is named ${title}.`);
  return within(found);
};

describe("US-BLK-52 Browse and filter templates", () => {
  it("shows only the picked category, keeps it in the address and says how many there are", async () => {
    await show();
    expect(titles()).toHaveLength(2);
    await press("Commerce");
    expect(titles()).toEqual(["Storefront"]);
    expect(window.location.search).toBe("?category=commerce");
    expect(screen.getByText("1 template").getAttribute("role")).toBe("status");
    await press("All");
    expect(titles()).toHaveLength(2);
    expect(window.location.search).toBe("");
  });

  it("opens a shared address with its category picked", async () => {
    search = "category=dashboards";
    await show();
    expect(titles()).toEqual(["Analytics dashboard"]);
    expect(screen.getByRole("button", { name: "Dashboards" }).getAttribute("aria-pressed")).toBe(
      "true",
    );
  });

  it("shows a card's name, line, stack, command and preview, and no tier", async () => {
    await show();
    const store = card("Storefront");
    expect(store.getByText("What Storefront holds.")).toBeDefined();
    const stack = within(store.getByRole("list", { name: "Built with" }));
    expect(stack.getAllByRole("listitem").map((node) => node.textContent)).toEqual([
      "Next.js",
      "Vite",
      "Tailwind 4",
    ]);
    expect(store.getByText("npx kolamui init", { exact: false })).toBeDefined();
    expect(screen.queryByText(/^(Free|Pro)$/)).toBeNull();
  });

  it("says when nothing matches, and clears the filter from there", async () => {
    search = "category=business";
    await show();
    expect(screen.getByText("No templates match.")).toBeDefined();
    expect(screen.getByText("Clear the filters to see all.")).toBeDefined();
    await press("Clear filters");
    expect(titles()).toHaveLength(2);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "All" }));
  });
});

describe("US-BLK-53 Copy a template's init command and preview it", () => {
  it("copies exactly the command, and reads Copied for 2 s", async () => {
    await show();
    await press("Copy npx kolamui init -t dashboard");
    expect(writeText.mock.calls).toEqual([["npx kolamui init -t dashboard"]]);
    const button = screen.getByRole("button", { name: "Copy npx kolamui init -t dashboard" });
    const status = card("Analytics dashboard").getByRole("status");
    expect(status.textContent).toBe("Copied");
    act(() => vi.advanceTimersByTime(1999));
    expect(button.dataset.copied).toBeDefined();
    act(() => vi.advanceTimersByTime(1));
    expect(button.dataset.copied).toBeUndefined();
    expect(status.textContent).toBe("");
  });

  it("opens the live preview in a new tab", async () => {
    await show();
    const preview = card("Storefront").getByRole("link", { name: /^Preview Storefront/ });
    expect(preview.getAttribute("href")).toBe("/templates/store/preview");
    expect(preview.getAttribute("target")).toBe("_blank");
  });
});

describe("US-BLK-56 Hide templates whose kits have not shipped", () => {
  it("marks a template in preview, and not a stable one", async () => {
    await show();
    expect(
      card("Storefront").getByText("Preview", {
        selector: "[data-slot=badge] *, [data-slot=badge]",
      }),
    ).toBeDefined();
    expect(card("Analytics dashboard").queryAllByText("Preview")).toHaveLength(1);
  });
});

describe("US-BLK-57 Start from a starter template on GitHub", () => {
  it("shows no starter, no clone command and no Starters chip until they are turned on", async () => {
    const asked = vi.fn();
    vi.stubGlobal("fetch", asked);
    await show();
    expect(titles()).toEqual(["Analytics dashboard", "Storefront"]);
    expect(screen.queryByText(/git clone/)).toBeNull();
    expect(screen.queryByRole("link", { name: /GitHub/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Starters" })).toBeNull();
    expect(asked).not.toHaveBeenCalled();
  });

  it("copies the clone command, and links to the repository in a new tab", async () => {
    await show(withStarters);
    expect(titles().slice(0, 2)).toEqual(["Starter · Next.js", "Starter · Vite + React Router"]);
    await press("Copy git clone https://github.com/haribrothers/kolam-vite-app");
    expect(writeText.mock.calls).toEqual([
      ["git clone https://github.com/haribrothers/kolam-vite-app"],
    ]);
    const link = card("Starter · Next.js").getByRole("link", { name: /^Use on GitHub/ });
    expect(link.getAttribute("href")).toBe("https://github.com/haribrothers/kolam-next-app");
    expect(link.getAttribute("target")).toBe("_blank");
  });

  it("gives every other card only the init command", async () => {
    await show(withStarters);
    expect(card("Storefront").queryByText(/git clone/)).toBeNull();
    expect(card("Storefront").queryByRole("link", { name: /GitHub/ })).toBeNull();
  });

  it("notes a starter whose repository waits for its sync", async () => {
    behind = ["next-app"];
    await show(withStarters);
    expect(card("Starter · Next.js").getByText("Updating to the latest release.")).toBeDefined();
    expect(card("Starter · Vite + React Router").queryByText(/Updating/)).toBeNull();
  });
});
