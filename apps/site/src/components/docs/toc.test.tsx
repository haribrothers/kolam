// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { TOCItemType } from "fumadocs-core/toc";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Toc, TocProvider } from "./toc";

const toc: TOCItemType[] = [
  { title: "Install", url: "#install", depth: 2 },
  { title: "Use it", url: "#use-it", depth: 2 },
];

// jsdom has no IntersectionObserver; the anchor store only needs one to exist. A click on an
// outline link selects its heading directly.
class StubObserver {
  observe() {}
  disconnect() {}
}

describe("On this page", () => {
  let errors: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.stubGlobal("IntersectionObserver", StubObserver);
    errors = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    errors.mockRestore();
  });

  it("marks the selected heading's link as the current location without a render error", () => {
    render(
      <TocProvider toc={toc}>
        <h2 id="install">Install</h2>
        <h2 id="use-it">Use it</h2>
        <Toc toc={toc} />
      </TocProvider>,
    );
    const install = screen.getByRole("link", { name: "Install" });
    const useIt = screen.getByRole("link", { name: "Use it" });
    expect(useIt.hasAttribute("aria-current")).toBe(false);

    act(() => {
      fireEvent.click(useIt);
    });
    expect(useIt.getAttribute("aria-current")).toBe("location");
    expect(useIt.getAttribute("data-active")).toBe("true");
    expect(install.hasAttribute("aria-current")).toBe(false);

    act(() => {
      fireEvent.click(install);
    });
    expect(install.getAttribute("aria-current")).toBe("location");
    expect(useIt.hasAttribute("aria-current")).toBe(false);

    // React reports a state update made while another component renders through console.error.
    expect(errors).not.toHaveBeenCalled();
  });
});
