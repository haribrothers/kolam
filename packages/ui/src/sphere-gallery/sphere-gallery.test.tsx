import { shareLayout } from "@kolamui/motion/layout";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { SphereGallery, type SphereGalleryProps } from ".";
import { sphereGalleryPresets } from "./presets";

vi.mock("@kolamui/motion/layout", async (original) => {
  const real = await original<typeof import("@kolamui/motion/layout")>();
  return { ...real, shareLayout: vi.fn(real.shareLayout) };
});

const names = ["Mugs", "Bowls", "Lamps", "Planters", "Cloth", "Brass", "Boards", "Runners"];
const images = names.map((title) => ({
  src: `/${title}.webp`,
  alt: `${title} on a shelf`,
  title,
  text: `All the ${title.toLowerCase()} we have.`,
  href: `#${title.toLowerCase()}`,
}));
const show = (props: Partial<SphereGalleryProps> = {}) =>
  render(<SphereGallery images={images} label="Shelves" {...props} />);
const region = () => screen.getByRole("region", { name: "Shelves" });
const tiles = () => region().querySelectorAll<HTMLElement>("[data-tile]");
const front = () => within(region()).getByRole("button", { name: /on a shelf$/ });
const press = (key: string) => fireEvent.keyDown(document.activeElement ?? document.body, { key });

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1000);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(500);
});
afterEach(() => {
  observeScreen.reset();
  vi.restoreAllMocks();
});

describe("US-MOT-44 SphereGallery", () => {
  it("is named, and holds a plain list of its pictures in order", () => {
    show();
    const list = within(region()).getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(images.length);
    expect(within(list).getAllByRole("listitem")[2]).toHaveTextContent("Lamps: Lamps on a shelf");
  });

  it("shows a still dome of the same pictures with reduced motion", () => {
    systemReduces(true);
    show();
    expect(region()).toHaveAttribute("data-state", "still");
    expect(tiles().length).toBeGreaterThan(20);
    expect(region().querySelector("canvas")).toBeNull();
    // Tiles near the front are upright and face the viewer; those to the side are turned.
    const turns = new Set([...tiles()].map((tile) => tile.style.transform));
    expect(turns.size).toBe(tiles().length);
  });

  it("shows the still dome where there is no WebGL2", async () => {
    systemReduces(false);
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    show();
    expect(tiles()).toHaveLength(0);
    act(() => observeScreen.show(region().querySelector("[data-stage]") as Element));
    await waitFor(() => expect(region()).toHaveAttribute("data-state", "still"));
    expect(tiles().length).toBeGreaterThan(20);
  });

  it("puts no picture beside itself", () => {
    systemReduces(true);
    show();
    const placed = [...tiles()].map((tile) => ({
      src: tile.querySelector("img")?.getAttribute("src"),
      at: (tile.style.transform.match(/-?[\d.e-]+/g) ?? []).slice(-4, -1).map(Number),
      size: Number.parseFloat(tile.style.width),
    }));
    for (const [index, one] of placed.entries()) {
      for (const other of placed.slice(index + 1)) {
        if (one.src !== other.src) continue;
        const far = Math.hypot(...one.at.map((part, axis) => part - (other.at[axis] ?? 0)));
        expect(far).toBeGreaterThan(one.size * 1.6);
      }
    }
  });

  it("looks around with the arrow keys and the buttons, and says where it is", () => {
    systemReduces(true);
    show();
    expect(front()).toHaveAccessibleName("Mugs on a shelf");
    front().focus();
    press("ArrowRight");
    const next = front().getAttribute("aria-label")?.split(" ")[0] ?? "";
    expect(next).not.toBe("Mugs");
    expect(
      screen.getByText(`${next}, ${names.indexOf(next) + 1} of ${images.length}`),
    ).toHaveAttribute("aria-live", "polite");
    press("ArrowLeft");
    expect(front()).toHaveAccessibleName("Mugs on a shelf");
    fireEvent.click(screen.getByRole("button", { name: "Look right" }));
    expect(front()).toHaveAccessibleName(`${next} on a shelf`);
  });

  it("opens the picture in front in a dialog, goes on, and gives the focus back", async () => {
    systemReduces(true);
    show();
    front().focus();
    fireEvent.click(front(), { detail: 0 });
    const dialog = await screen.findByRole("dialog", { name: "Mugs" });
    await waitFor(() =>
      expect(within(dialog).getByRole("img")).toHaveAccessibleName("Mugs on a shelf"),
    );
    expect(within(dialog).getByText("1 of 8")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Next" }));
    expect(await screen.findByRole("dialog", { name: "Bowls" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(front()).toHaveFocus());
    await waitFor(() => expect(front()).toHaveAccessibleName("Bowls on a shelf"));
  });

  it("shows labelled links in the menu, which the arrow keys step through", () => {
    systemReduces(true);
    show({ mode: "menu" });
    expect(within(region()).getByRole("link", { name: "Mugs" })).toHaveAttribute("href", "#mugs");
    expect(screen.getByText("All the mugs we have.")).toBeInTheDocument();
    within(region()).getByRole("link").focus();
    press("ArrowRight");
    press("ArrowRight");
    expect(within(region()).getByRole("link", { name: "Lamps" })).toHaveFocus();
    expect(screen.getByText("Lamps, 3 of 8")).toHaveAttribute("aria-live", "polite");
    press("ArrowUp");
    expect(within(region()).queryByRole("link", { name: "Lamps" })).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("goes in order with Previous and Next, round the end", () => {
    systemReduces(true);
    show({ mode: "menu" });
    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    expect(within(region()).getByRole("link", { name: "Runners" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(within(region()).getByRole("link", { name: "Bowls" })).toBeInTheDocument();
  });

  it("dims the tiles around the menu's front one by `dim`", () => {
    systemReduces(true);
    show({ mode: "menu", dim: 0.75 });
    const seen = [...tiles()].map((tile) => Number(tile.querySelector("img")?.style.opacity));
    expect(Math.max(...seen)).toBeCloseTo(1, 1);
    expect(seen.filter((one) => Math.abs(one - 0.25) < 0.02).length).toBeGreaterThan(3);
  });

  it.each([
    ["beside the front tile", 1000, 500],
    ["over and under it in a narrow box", 340, 500],
  ])("keeps the ground clear behind the menu's words, %s", (_, width, height) => {
    systemReduces(true);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(width);
    show({ mode: "menu" });
    const root = region();
    const large = Number.parseFloat(root.style.getPropertyValue("--sphere-tile"));
    for (let step = 0; step < 12; step++) {
      fireEvent.click(screen.getByRole("button", { name: "Next" }));
      if (step % 4 === 3) {
        within(root).getByRole("link").focus();
        press(step % 8 === 3 ? "ArrowUp" : "ArrowDown");
      }
      const focal = Number.parseFloat(
        root.querySelector<HTMLElement>("[style*=perspective]")?.style.perspective ?? "",
      );
      for (const tile of tiles()) {
        if (Number(tile.querySelector("img")?.style.opacity) < 0.05) continue;
        const [x = 0, y = 0, z = 0] = (tile.style.transform.match(/-?[\d.e-]+/g) ?? [])
          .slice(-4, -1)
          .map(Number);
        const near = focal / (focal - z);
        const [across, down] = [Math.abs(x * near), Math.abs(y * near)];
        const reach = (Number.parseFloat(tile.style.width) / 2) * near;
        if (Math.hypot(across, down) < 2) expect(reach * 2).toBeCloseTo(large, 0);
        else if (width > 600) expect(down - reach).toBeGreaterThan(height * 0.15);
        else if (down + reach > large / 2 + 12) expect(across - reach).toBeGreaterThan(150);
      }
    }
  });

  it("turns and narrows the dome's tiles towards its sides", () => {
    systemReduces(true);
    show();
    // How much of its width a tile shows: the cosine it is turned away by, from its matrix.
    const turned = [...tiles()].map((tile) =>
      Number(tile.style.transform.match(/-?[\d.e-]+/g)?.slice(1)[0]),
    );
    expect(Math.max(...turned)).toBeGreaterThan(0.99);
    expect(Math.min(...turned)).toBeLessThan(0.55);
  });

  it("fetches what the dialog grows with once it is in view and the page is idle", async () => {
    systemReduces(false);
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    vi.mocked(shareLayout).mockClear();
    show();
    expect(shareLayout).not.toHaveBeenCalled();
    act(() => observeScreen.show(region().querySelector("[data-stage]") as Element));
    act(() => observeScreen.show(region()));
    await waitFor(() => expect(shareLayout).toHaveBeenCalled());
  });

  it("has more, smaller tiles with more columns, and rounder ones with a larger radius", () => {
    systemReduces(true);
    const { rerender } = show({ columns: 16, tileRadius: 50 });
    const [few, wide] = [tiles().length, Number.parseFloat(tiles()[0]?.style.width ?? "")];
    expect(Number.parseFloat(tiles()[0]?.style.borderRadius ?? "")).toBeGreaterThan(wide * 0.4);
    rerender(<SphereGallery images={images} label="Shelves" columns={48} tileRadius={0} />);
    expect(tiles().length).toBeGreaterThan(few);
    expect(Number.parseFloat(tiles()[0]?.style.width ?? "")).toBeLessThan(wide);
    expect(tiles()[0]?.style.borderRadius).toBe("0px");
  });

  it("fades into its colour at all four edges, and not with 0", () => {
    systemReduces(true);
    const { container, rerender } = show({ fadeColor: "accent" });
    const root = container.querySelector<HTMLElement>("[data-slot=sphere-gallery]");
    expect(root?.style.getPropertyValue("--sphere-fade")).toBe("var(--accent)");
    expect(container.querySelector("[data-edges]")).not.toBeNull();
    rerender(<SphereGallery images={images} label="Shelves" edgeFade={0} />);
    expect(container.querySelector("[data-edges]")).toBeNull();
  });

  it("has no autoplay controls without autoplay or with reduced motion", () => {
    systemReduces(true);
    show({ mode: "menu", autoplay: 2 });
    expect(screen.queryByRole("button", { name: "Pause" })).toBeNull();
  });

  it("offers Pause while the menu goes on by itself", () => {
    systemReduces(false);
    show({ mode: "menu", autoplay: 2 });
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
  });

  it.each(Object.keys(sphereGalleryPresets))("passes axe with the preset %s", async (preset) => {
    systemReduces(true);
    const { container } = show({ preset: preset as keyof typeof sphereGalleryPresets });
    expect((await axe(container)).violations).toEqual([]);
  });

  it("holds an empty list without a fuss", () => {
    systemReduces(true);
    show({ images: [] });
    expect(region()).toBeInTheDocument();
  });
});
