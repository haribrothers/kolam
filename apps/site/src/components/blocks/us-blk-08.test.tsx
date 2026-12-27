// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { blockView } from "@/lib/blocks";
import type { BlockCode } from "@/lib/gallery";
import { BlockCodeView } from "./block-code";

const writeText = vi.fn<(text: string) => Promise<void>>();
const fetched = vi.fn<(url: string) => Promise<Response>>();

// A block whose Base UI and Radix files differ.
const both: BlockCode = {
  files: [
    { path: "menu-01.tsx", code: "base ui menu\n" },
    { path: "data.ts", code: "export const items = [];\n" },
  ],
  radix: [
    { path: "menu-01.tsx", code: "radix menu\n" },
    { path: "slot.tsx", code: "radix slot\n" },
  ],
};

beforeEach(() => {
  writeText.mockReset().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  vi.stubGlobal("fetch", fetched);
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const serve = (code: BlockCode) => fetched.mockImplementation(async () => Response.json(code));
const files = () => screen.getAllByRole("tab").map((tab) => tab.textContent);
const shown = () => document.querySelector("pre")?.textContent;

describe("US-BLK-08 Read and copy a block's code", () => {
  it("reads ?view=code, and shows the preview for anything else", () => {
    expect(blockView("code")).toBe("code");
    expect(blockView("preview")).toBe("preview");
    expect(blockView("nope")).toBe("preview");
    expect(blockView(null)).toBe("preview");
  });

  it("switches the files between Base UI and Radix for a block with both", async () => {
    serve(both);
    render(<BlockCodeView name="menu-01" />);
    expect(await screen.findAllByRole("tab")).toHaveLength(2);
    // The block's own file comes first and is the one open.
    expect(files()).toEqual(["menu-01.tsx", "data.ts"]);
    expect(shown()).toContain("base ui menu");
    await act(async () => fireEvent.click(screen.getByRole("radio", { name: "Radix" })));
    expect(files()).toEqual(["menu-01.tsx", "slot.tsx"]);
    expect(shown()).toContain("radix menu");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Copy code" })));
    expect(writeText).toHaveBeenCalledWith("radix menu\n");
  });

  it("has no primitives switch for a block with one set of files", async () => {
    serve({ files: both.files });
    render(<BlockCodeView name="menu-02" />);
    expect(await screen.findAllByRole("tab")).toHaveLength(2);
    expect(screen.queryByRole("radiogroup", { name: "Primitives" })).toBeNull();
  });

  it("says when the code doesn't load, and tries again", async () => {
    fetched.mockRejectedValueOnce(new Error("offline"));
    render(<BlockCodeView name="menu-03" />);
    expect((await screen.findByRole("alert")).textContent).toContain("The code didn’t load.");
    serve(both);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Try again" })));
    expect(await screen.findAllByRole("tab")).toHaveLength(2);
  });
});
