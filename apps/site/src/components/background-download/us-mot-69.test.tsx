// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { Capture } from "@/lib/background-download/render";
import { statusOf } from "./background-download";
import { DownloadDialog, type DownloadDialogProps } from "./download-dialog";

beforeAll(() => {
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
afterEach(cleanup);

function open(props: Partial<DownloadDialogProps> = {}) {
  const spies = { onMake: vi.fn(), onCancel: vi.fn(), onSave: vi.fn(), onOpenChange: vi.fn() };
  render(
    <DownloadDialog
      open
      capture={{ name: "dawn-rays", still: false } as Capture}
      mp4
      reduced={false}
      making={{ state: "idle" }}
      {...spies}
      {...props}
    />,
  );
  return { ...spies, dialog: within(screen.getByRole("dialog", { name: "Download background" })) };
}
const format = (name: string) => screen.getByRole("radio", { name });

describe("US-MOT-69 the Download dialog", () => {
  it("offers the four formats, the sizes and, for a clip, the length", () => {
    const { dialog, onMake } = open();
    expect(dialog.getAllByRole("radio").map((radio) => radio.textContent)).toEqual([
      "JPG",
      "PNG",
      "MP4",
      "GIF",
    ]);
    expect(dialog.getByRole("combobox", { name: "Size" }).textContent).toContain("1920 × 1080");
    expect(dialog.getByRole("combobox", { name: "Length" }).textContent).toContain("6 seconds");
    fireEvent.click(format("PNG"));
    expect(dialog.queryByRole("combobox", { name: "Length" })).toBeNull();
    fireEvent.click(dialog.getByRole("button", { name: "Download" }));
    expect(onMake).toHaveBeenCalledWith(
      { format: "png", size: { width: 1920, height: 1080 }, seconds: 0 },
      "dawn-rays-1920x1080.png",
    );
  });

  it("turns MP4 off, and says why, in a browser that can't make one", () => {
    const { dialog } = open({ mp4: false });
    expect(dialog.getByText("This browser can't make MP4 files.")).toBeDefined();
    expect(
      format("MP4").getAttribute("aria-disabled") ?? format("MP4").hasAttribute("disabled"),
    ).toBeTruthy();
    expect(format("JPG").getAttribute("aria-checked")).toBe("true");
  });

  it("says what a GIF gives up, and how large it will be", () => {
    const { dialog } = open();
    fireEvent.click(format("GIF"));
    expect(
      dialog.getByText("GIF has 256 colours, so gradients may show bands. MP4 looks better."),
    ).toBeDefined();
    expect(dialog.getByTestId("fitted-size").textContent).toContain("1280 × 720");
  });

  it("starts on JPG with reduced motion, and plays no clip by itself", () => {
    open({
      reduced: true,
      making: { state: "done", url: "blob:clip", name: "dawn-rays-1920x1080.mp4", format: "mp4" },
    });
    expect(format("JPG").getAttribute("aria-checked")).toBe("true");
    expect(screen.getByLabelText<HTMLVideoElement>("The clip you made").autoplay).toBe(false);
  });

  it("shows progress with Cancel, and says when the file is ready or failed", () => {
    const { dialog, onCancel } = open({ making: { state: "making", share: 0.42 } });
    expect(dialog.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("42");
    fireEvent.click(dialog.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalled();
    expect(statusOf({ state: "failed" })).toBe("Couldn't make the file. Try a smaller size.");
    expect(statusOf({ state: "done", url: "", name: "", format: "jpg" })).toBe("Download ready");
  });
});
