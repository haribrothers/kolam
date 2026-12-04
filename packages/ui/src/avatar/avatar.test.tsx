import { eachPrimitive } from "@internal/testing/primitives";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import { Avatar, AvatarGroup, implementations } from ".";
import { initialsOf, tintOf } from "./styles";

/** Images named loads.png load; any other src fails, as a broken link would. */
function stubImages() {
  class FakeImage {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    complete = false;
    naturalWidth = 0;
    referrerPolicy = "";
    crossOrigin: string | null = null;
    private listeners: Record<string, ((event: { currentTarget: unknown }) => void)[]> = {};
    addEventListener(type: string, listener: (event: { currentTarget: unknown }) => void) {
      this.listeners[type] = [...(this.listeners[type] ?? []), listener];
    }
    removeEventListener() {}
    set src(value: string) {
      const loads = value.endsWith("loads.png");
      queueMicrotask(() => {
        this.complete = true;
        this.naturalWidth = loads ? 24 : 0;
        const type = loads ? "load" : "error";
        (type === "load" ? this.onload : this.onerror)?.();
        for (const listener of this.listeners[type] ?? []) listener({ currentTarget: this });
      });
    }
  }
  vi.stubGlobal("Image", FakeImage);
}

afterEach(() => vi.unstubAllGlobals());

describe.each(eachPrimitive(implementations))("US-CMP-21 Avatar (%s)", (primitive) => {
  const renderIn = (ui: ReactNode) =>
    render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);
  const avatar = (container: HTMLElement) =>
    container.querySelector("[data-slot=avatar]") as HTMLElement;

  it.each([
    ["xs", "size-5"],
    ["sm", "size-6"],
    ["md", "size-8"],
    ["lg", "size-10"],
    ["xl", "size-16"],
  ] as const)("is %s: 20, 24, 32, 40 or 64 px", (size, token) => {
    const { container } = renderIn(<Avatar size={size} name="Meera Iyer" />);
    expect(avatar(container).className).toMatch(new RegExp(`\\b${token}\\b`));
  });

  it('shows initials ("MI") when the image fails to load', async () => {
    stubImages();
    const { container } = renderIn(<Avatar src="/missing.png" name="Meera Iyer" />);
    // Let the image report its failure before looking.
    await act(async () => {});
    expect(container.querySelector("[data-slot=avatar-fallback]")).toHaveTextContent(/^MI$/);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByRole("img", { name: "Meera Iyer" })).toBeInTheDocument();
  });

  it("shows the photo once it loads", async () => {
    stubImages();
    const { container } = renderIn(<Avatar src="/loads.png" name="Meera Iyer" />);
    await waitFor(() => expect(container.querySelector("img")).not.toBeNull());
    expect(container.querySelector("img")).toHaveAttribute("src", "/loads.png");
    expect(container.querySelector("[data-slot=avatar-fallback]")).toBeNull();
    expect(screen.getByRole("img", { name: "Meera Iyer" })).toBeInTheDocument();
  });

  it("gives the same name the same tint from --avatar-1…3 every time", () => {
    const tintClass = (name: string) => {
      const { container, unmount } = renderIn(<Avatar name={name} />);
      const fallback = container.querySelector("[data-slot=avatar-fallback]") as HTMLElement;
      const tint = fallback.className.match(/\bbg-avatar-[123]\b/)?.[0];
      unmount();
      return tint;
    };
    const names = ["Meera Iyer", "Asha Kumar", "Ravi Shah", "Divya Menon", "Kiran Rao"];
    const first = names.map(tintClass);
    expect(first.every(Boolean)).toBe(true);
    expect(names.map(tintClass)).toEqual(first);
    expect(new Set(first).size).toBeGreaterThan(1);
    expect(first[0]).toBe(`bg-avatar-${tintOf("Meera Iyer") + 1}`);
  });

  it('shows 3 avatars then "+3" for 6 people with max={3}', () => {
    const { container } = renderIn(
      <AvatarGroup max={3}>
        {["Asha Kumar", "Ravi Shah", "Divya Menon", "Meera Iyer", "Kiran Rao", "Sana Ali"].map(
          (name) => (
            <Avatar key={name} name={name} />
          ),
        )}
      </AvatarGroup>,
    );
    const group = container.querySelector("[data-slot=avatar-group]") as HTMLElement;
    const avatars = group.querySelectorAll("[data-slot=avatar]");
    expect(avatars).toHaveLength(3);
    expect([...avatars].map((a) => a.getAttribute("aria-label"))).toEqual([
      "Asha Kumar",
      "Ravi Shah",
      "Divya Menon",
    ]);
    const overflow = group.lastElementChild as HTMLElement;
    expect(overflow).toHaveAttribute("data-slot", "avatar-overflow");
    expect(overflow.querySelector("[aria-hidden]")).toHaveTextContent(/^\+3$/);
    expect(overflow).toHaveTextContent("3 more");
  });

  it("gives every avatar in a group the group's size", () => {
    const { container } = renderIn(
      <AvatarGroup size="lg">
        <Avatar name="Asha Kumar" />
        <Avatar name="Ravi Shah" />
      </AvatarGroup>,
    );
    for (const a of container.querySelectorAll("[data-slot=avatar]")) {
      expect(a.className).toMatch(/\bsize-10\b/);
    }
  });

  it("says the status in words next to the name", () => {
    const { container } = renderIn(<Avatar name="Asha Kumar" status="online" />);
    expect(screen.getByRole("img", { name: "Asha Kumar, online" })).toBeInTheDocument();
    const dot = container.querySelector("[data-slot=avatar-status]") as HTMLElement;
    expect(dot.className).toMatch(/\bbg-success\b/);
    expect(dot.className).toMatch(/\brounded-full\b/);
  });

  it("draws a square for teams and an icon when there is no name", () => {
    const { container, rerender } = renderIn(<Avatar name="Design Team" shape="square" />);
    expect(container.querySelector("[data-slot=avatar] > span")?.className).toMatch(
      /\brounded-badge\b/,
    );
    rerender(
      <PrimitivesProvider value={primitive}>
        <Avatar />
      </PrimitivesProvider>,
    );
    expect(container.querySelector("[data-slot=avatar-fallback] svg")).not.toBeNull();
    expect(avatar(container)).toHaveAttribute("aria-hidden", "true");
  });

  it("is not focusable unless it links somewhere", async () => {
    renderIn(
      <>
        <Avatar name="Asha Kumar" />
        <a href="#members">
          <Avatar name="Ravi Shah" />
        </a>
      </>,
    );
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "Ravi Shah" })).toHaveFocus();
  });

  it("has no axe violations", async () => {
    const { container } = renderIn(
      <>
        <Avatar name="Meera Iyer" />
        <Avatar name="Asha Kumar" status="away" />
        <Avatar />
        <AvatarGroup max={2}>
          <Avatar name="Asha Kumar" />
          <Avatar name="Ravi Shah" />
          <Avatar name="Divya Menon" />
        </AvatarGroup>
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});

describe("US-CMP-21 avatar initials", () => {
  it("takes the first letters of the first and last names", () => {
    expect(initialsOf("Meera Iyer")).toBe("MI");
    expect(initialsOf("asha devi kumar")).toBe("AK");
    expect(initialsOf("Ravi")).toBe("R");
    expect(initialsOf("")).toBe("");
  });
});
