import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { observeScreen, systemReduces } from "../../test/effects";
import { FolderOpen, type FolderOpenProps } from ".";

const animate = vi.fn((..._args: unknown[]) => ({ cancel() {} }) as unknown as Animation);
afterEach(() => {
  observeScreen.reset();
  animate.mockClear();
  Reflect.deleteProperty(Element.prototype, "animate");
});

const papers = ["Floor plan", "Quote", "Tiles", "Permit", "Photos", "Old bills"].map((title) => ({
  id: title,
  title,
}));
const show = (props: Partial<FolderOpenProps> = {}) =>
  render(<FolderOpen label="House on Lake Road" items={papers} {...props} />);
const folder = () => screen.getByRole("button", { name: /House on Lake Road/ });
const root = () => document.querySelector("[data-slot=folder-open]") as HTMLElement;
const isOpen = () => folder().getAttribute("aria-expanded") === "true";
const sheets = () => [...root().querySelectorAll<HTMLElement>("li")];

describe("US-MOT-51 FolderOpen", () => {
  it("opens on hover, on focus and when it is pressed", async () => {
    const user = userEvent.setup();
    show();
    expect(isOpen()).toBe(false);
    fireEvent.pointerEnter(folder().parentElement as HTMLElement, { pointerType: "mouse" });
    expect(isOpen()).toBe(true);
    fireEvent.pointerLeave(root());
    expect(isOpen()).toBe(false);
    await user.tab();
    expect(folder()).toHaveFocus();
    expect(isOpen()).toBe(true);
    act(() => folder().blur());
    expect(isOpen()).toBe(false);
    await user.click(folder());
    fireEvent.pointerLeave(root());
    act(() => folder().blur());
    expect(isOpen()).toBe(true);
  });

  it("brings up to five papers out, fanned above it", () => {
    show({ defaultOpen: true });
    expect(sheets()).toHaveLength(5);
    expect(folder()).toHaveTextContent("6 papers");
    const turns = sheets().map((sheet) =>
      Number(/rotate\((-?[\d.]+)/.exec(sheet.style.transform)?.[1]),
    );
    expect(turns).toEqual([-24, -12, 0, 12, 24]);
  });

  it("stands every other paper higher and behind where there is too little room side by side", () => {
    const width = vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(328);
    show({ defaultOpen: true });
    width.mockRestore();
    const tops = sheets().map((sheet) => Number(/, (-?[\d.]+)px/.exec(sheet.style.transform)?.[1]));
    const layers = sheets().map((sheet) => Number(sheet.style.zIndex));
    expect(Math.max(tops[1] ?? 0, tops[3] ?? 0)).toBeLessThan(
      Math.min(...[0, 2, 4].map((at) => tops[at] ?? 0)) - 40,
    );
    expect(Math.max(layers[1] ?? 9, layers[3] ?? 9)).toBeLessThan(layers[0] ?? 0);
  });

  it('hangs them in a row with style="float", swaying while it is on screen', () => {
    show({ defaultOpen: true, style: "float" });
    const heights = sheets().map((sheet) =>
      Number(/, (-?[\d.]+)px/.exec(sheet.style.transform)?.[1]),
    );
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(10);
    expect(root()).not.toHaveAttribute("data-hanging");
    act(() => observeScreen.show(root()));
    expect(root()).toHaveAttribute("data-hanging");
  });

  it("moves focus between the papers with the arrow keys, and Enter chooses one", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    show({ onSelect });
    await user.tab();
    await user.keyboard("{ArrowRight}");
    await waitFor(() => expect(screen.getByRole("button", { name: "Floor plan" })).toHaveFocus());
    await user.keyboard("{ArrowRight}");
    await waitFor(() => expect(screen.getByRole("button", { name: "Quote" })).toHaveFocus());
    await user.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(papers[1]);
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    await waitFor(() => expect(isOpen()).toBe(true));
  });

  it("closes on Escape and gives focus back to the folder", async () => {
    const user = userEvent.setup();
    show();
    await user.tab();
    await user.keyboard("{ArrowRight}");
    await waitFor(() => expect(screen.getByRole("button", { name: "Floor plan" })).toHaveFocus());
    await user.keyboard("{Escape}");
    expect(isOpen()).toBe(false);
    expect(folder()).toHaveFocus();
  });

  it("is open or closed at once under reduced motion", async () => {
    systemReduces(true);
    Element.prototype.animate = animate as never;
    show({ style: "float" });
    await userEvent.click(folder());
    act(() => observeScreen.show(root()));
    expect(isOpen()).toBe(true);
    expect(animate).not.toHaveBeenCalled();
    expect(root()).toHaveAttribute("data-still");
    expect(folder().className).toContain("group-data-still/folder:transition-none");
  });

  it("keeps the papers of a closed folder out of reach", () => {
    show();
    expect(root().querySelector("ul")).toHaveAttribute("inert");
  });

  it("has no accessibility problems, closed or open", async () => {
    const { container, unmount } = show();
    expect((await axe(container)).violations).toEqual([]);
    unmount();
    const open = show({ defaultOpen: true });
    expect((await axe(open.container)).violations).toEqual([]);
  });
});
