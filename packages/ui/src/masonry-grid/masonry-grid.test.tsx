import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { MasonryGrid, type MasonryGridProps } from ".";
import { masonryGridPresets } from "./presets";

const items = [
  ["Shore", 0.5],
  ["Hills", 2],
  ["Tram", 1],
  ["Cliffs", 1],
  ["Cabin", 1],
].map(([title, aspect]) => ({
  src: `/${title}.webp`,
  alt: `${title} at dawn`,
  title: String(title),
  aspect: Number(aspect),
}));
const show = (props: Partial<MasonryGridProps> = {}) =>
  render(<MasonryGrid items={items} label="Prints" {...props} />);
const tiles = () => within(screen.getByRole("list", { name: "Prints" })).getAllByRole("listitem");
const column = (tile: number) => tiles()[tile]?.style.insetInlineStart.match(/\* (\d)\)$/)?.[1];
const tile = (name: string) => screen.getByRole("button", { name: new RegExp(`^${name} at dawn`) });

afterEach(() => {
  observeScreen.reset();
  vi.restoreAllMocks();
});

describe("US-MOT-34 MasonryGrid", () => {
  it("puts each picture in the shortest column and keeps the reading order", () => {
    show();
    // The tall one fills the first column, so the next ones go under the short ones.
    expect([0, 1, 2, 3, 4].map(column)).toEqual(["0", "1", "2", "1", "2"]);
    expect(screen.getAllByRole("img").map((image) => image.getAttribute("alt"))).toEqual(
      items.map(({ alt }) => alt),
    );
  });

  it("has as many columns as asked", () => {
    show({ columns: 2 });
    expect([0, 1, 2, 3, 4].map(column)).toEqual(["0", "1", "1", "1", "0"]);
  });

  it("shows fewer columns where there is no room, and moves the tiles there", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(150);
    show({ columns: 4 });
    expect(new Set([0, 1, 2, 3, 4].map(column))).toEqual(new Set(["0", "1"]));
  });

  it("raises its tiles one after another as they come into view", () => {
    const animate = vi.fn((..._: unknown[]) => ({ cancel() {} }));
    Object.assign(HTMLElement.prototype, { animate });
    try {
      show();
      const rises = tiles().map((one) => one.firstElementChild as HTMLElement);
      expect(rises[0]?.className).toContain("opacity-0");
      act(() => {
        for (const rise of rises) observeScreen.show(rise);
      });
      expect(rises[0]?.className).not.toContain("opacity-0");
      expect(
        animate.mock.calls.map(([, timing]) => (timing as KeyframeAnimationOptions).delay),
      ).toEqual([0, 40, 80, 120, 160]);
    } finally {
      Reflect.deleteProperty(HTMLElement.prototype, "animate");
    }
  });

  it("gives the tiles that a filter leaves their new places", () => {
    const { rerender } = show();
    rerender(<MasonryGrid items={items.slice(2)} label="Prints" />);
    expect(tiles()).toHaveLength(3);
    expect([0, 1, 2].map(column)).toEqual(["0", "1", "2"]);
    expect(screen.getByRole("list")).toHaveAttribute("data-motion-layout");
  });

  it("opens a tile in a dialog and moves on with the buttons and the arrow keys", async () => {
    show();
    await userEvent.click(tile("Hills"));
    const dialog = await screen.findByRole("dialog", { name: "Hills" });
    expect(within(dialog).getByText("2 of 5")).toBeVisible();
    await userEvent.click(within(dialog).getByRole("button", { name: "Next" }));
    expect(screen.getByRole("dialog", { name: "Tram" })).toBeVisible();
    expect(within(dialog).getByText("3 of 5: Tram at dawn")).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Previous" }));
    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(screen.getByRole("dialog", { name: "Cabin" })).toBeVisible();
    await userEvent.keyboard("{Home}");
    expect(screen.getByRole("dialog", { name: "Shore" })).toBeVisible();
  });

  it("closes back to the tile of the picture that shows, with focus on it", async () => {
    show();
    await userEvent.click(tile("Shore"));
    const dialog = await screen.findByRole("dialog");
    fireEvent.keyDown(within(dialog).getByRole("button", { name: "Next" }), { key: "ArrowRight" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(tile("Hills")).toHaveFocus());
  });

  it("shows plain pictures with openOnClick off", () => {
    show({ openOnClick: false });
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getAllByRole("img")).toHaveLength(5);
  });

  it("keeps captions for screen readers when they are off", () => {
    show({ captions: "none" });
    expect(screen.getByText("Shore").parentElement?.className).toContain("sr-only");
  });

  it("is in place at once under reduced motion", () => {
    systemReduces(true);
    const { rerender } = show();
    const rise = tiles()[0]?.firstElementChild;
    expect(rise?.className).toContain("transition-none");
    expect(rise?.className).not.toContain("opacity-0");
    rerender(<MasonryGrid items={items.slice(3)} label="Prints" />);
    expect(screen.getAllByRole("img")).toHaveLength(2);
  });

  it("changes the look with each preset", () => {
    const looks = Object.keys(masonryGridPresets).map((preset) => {
      const { container, unmount } = show({ preset: preset as MasonryGridProps["preset"] });
      const markup = container.innerHTML.replace(/_r_\w+_/g, "");
      unmount();
      return markup;
    });
    expect(new Set(looks).size).toBe(5);
  });

  it("has no accessibility problems", async () => {
    const { container } = show();
    expect((await axe(container)).violations).toEqual([]);
  });
});
