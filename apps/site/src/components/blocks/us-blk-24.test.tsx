// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BlockPage } from "@/app/preview/[item]/block-page";

beforeEach(() => {
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { ready: Promise.resolve() },
  });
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

describe("US-BLK-24 the sign-in preview", () => {
  it("checks the form without submitting the page it is on", async () => {
    const native = vi.fn((event: Event) => event.preventDefault());
    HTMLFormElement.prototype.requestSubmit = () => {
      throw new Error("The frame can't submit a form.");
    };
    render(
      <BlockPage item="sign-in-01" title="Sign-in" mode="light" theme={undefined} dir="ltr" />,
    );
    const button = await screen.findByRole("button", { name: "Sign in" });
    document.addEventListener("submit", native);
    // The click is stopped, so the browser never gets to submit the form itself.
    expect(fireEvent.click(button)).toBe(false);
    expect(await screen.findByText("Enter your work email.")).toBeTruthy();
    expect(native).toHaveBeenCalledOnce();
    document.removeEventListener("submit", native);
  });
});
