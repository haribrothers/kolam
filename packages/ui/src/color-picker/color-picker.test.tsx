import { eachPrimitive } from "@internal/testing/primitives";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { implementations } from ".";
import { describeContrast, parseHex } from "./styles";

afterEach(() => {
  delete (window as { EyeDropper?: unknown }).EyeDropper;
});

describe("colour helpers", () => {
  it("reads 3, 6 and 8 hex digits and nothing else", () => {
    expect(parseHex("#e52")).toEqual({ hex: "#EE5522", a: 1 });
    expect(parseHex("E0502A")).toEqual({ hex: "#E0502A", a: 1 });
    expect(parseHex("#E0502A80")?.a).toBeCloseTo(128 / 255);
    for (const bad of ["", "#E050", "#E0502", "#E0502A8", "#GGGGGG"])
      expect(parseHex(bad)).toBeNull();
  });

  it("rounds the contrast ratio down and names the verdict", () => {
    expect(describeContrast("#E0502A", "#FFFFFF")?.text).toBe(
      "3.9:1 on white. Fine for large text only.",
    );
    expect(describeContrast("#1C1917", "#FFFFFF")?.level).toBe("all");
    expect(describeContrast("#E8A317", "#FFFFFF")?.text).toMatch(/Too low for text\.$/);
    expect(describeContrast("#FFFFFF", "#000000")?.text).toBe("21:1 on black. Fine for all text.");
  });
});

describe.each(eachPrimitive(implementations))("ColorPicker (%s)", (_name, ColorPicker) => {
  const area = () => screen.getByRole("slider", { name: "Saturation and brightness" });
  const hex = () => screen.getByRole("textbox", { name: "Hex colour" });

  it("moves the area handle 1% per arrow key and 10% with Shift", async () => {
    const onValueChange = vi.fn();
    render(
      <ColorPicker
        variant="inline"
        defaultValue="#808080"
        onValueChange={onValueChange}
        aria-label="Accent"
      />,
    );
    const handle = area();
    expect(handle).toHaveAttribute("aria-valuenow", "0");
    expect(handle).toHaveAttribute("aria-valuetext", "Saturation 0%, brightness 50%");
    handle.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(handle).toHaveAttribute("aria-valuetext", "Saturation 1%, brightness 50%");
    await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(handle).toHaveAttribute("aria-valuetext", "Saturation 11%, brightness 50%");
    await userEvent.keyboard("{ArrowUp}");
    expect(handle).toHaveAttribute("aria-valuetext", "Saturation 11%, brightness 51%");
    await userEvent.keyboard("{Shift>}{ArrowDown}{/Shift}");
    expect(handle).toHaveAttribute("aria-valuetext", "Saturation 11%, brightness 41%");
    expect(handle.style.left).toBe("11%");
    expect(Number.parseFloat(handle.style.top)).toBeCloseTo(100 - (128 / 255) * 100 + 9, 2);
    expect(onValueChange).toHaveBeenCalledTimes(4);
    expect(hex()).toHaveValue(onValueChange.mock.lastCall?.[0]);
  });

  it("moves the hue with arrow keys", async () => {
    render(<ColorPicker variant="inline" defaultValue="#FF0000" />);
    const hue = screen.getByRole("slider", { name: "Hue" });
    hue.focus();
    await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}{ArrowRight}");
    expect(hue).toHaveAttribute("aria-valuenow", "11");
  });

  it("applies 6 or 8 hex digits as typed and 3 on Enter", async () => {
    const onValueChange = vi.fn();
    render(<ColorPicker variant="inline" alpha onValueChange={onValueChange} />);
    await userEvent.clear(hex());
    await userEvent.type(hex(), "E0502A");
    expect(onValueChange).toHaveBeenLastCalledWith("#E0502A");
    await userEvent.type(hex(), "80");
    expect(onValueChange).toHaveBeenLastCalledWith("#E0502A80");
    expect(screen.getByRole("slider", { name: "Opacity" })).toHaveAttribute("aria-valuenow", "50");
    await userEvent.clear(hex());
    await userEvent.type(hex(), "2f6{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith("#22FF66");
    expect(hex()).toHaveValue("#22FF66");
  });

  it("shows an error for other lengths and keeps the last valid colour", async () => {
    const onValueChange = vi.fn();
    render(<ColorPicker variant="inline" defaultValue="#2F6FB0" onValueChange={onValueChange} />);
    await userEvent.clear(hex());
    await userEvent.type(hex(), "E0502");
    await userEvent.tab();
    expect(hex()).toHaveAttribute("aria-invalid", "true");
    expect(hex()).toHaveAccessibleDescription("Enter 3, 6 or 8 hex digits");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(area().style.backgroundColor).toBe("rgb(47, 111, 176)");
    await userEvent.clear(hex());
    await userEvent.type(hex(), "E0502A");
    expect(hex()).not.toHaveAttribute("aria-invalid");
  });

  it("checks contrast against the background it is given", () => {
    render(<ColorPicker variant="inline" defaultValue="#E0502A" contrastAgainst="#FFFFFF" />);
    expect(screen.getByText("3.9:1 on white. Fine for large text only.")).toBeInTheDocument();
  });

  it("picks a swatch and marks it pressed", async () => {
    const onValueChange = vi.fn();
    render(
      <ColorPicker
        variant="inline"
        defaultValue="#E0502A"
        swatches={["#E0502A", "#2F6FB0"]}
        onValueChange={onValueChange}
      />,
    );
    expect(screen.getByRole("button", { name: "#E0502A" })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(screen.getByRole("button", { name: "#2F6FB0" }));
    expect(onValueChange).toHaveBeenLastCalledWith("#2F6FB0");
    expect(screen.getByRole("button", { name: "#2F6FB0" })).toHaveAttribute("aria-pressed", "true");
  });

  it("opens the panel from a trigger that shows the colour", async () => {
    render(<ColorPicker aria-label="Accent" defaultValue="#E0502A" />);
    const trigger = screen.getByRole("button", { name: "Accent: #E0502A" });
    expect(trigger).toHaveTextContent("#E0502A");
    expect(screen.queryByRole("dialog")).toBeNull();
    await userEvent.click(trigger);
    expect(await screen.findByRole("dialog", { name: "Accent" })).toBeInTheDocument();
    expect(area()).toBeInTheDocument();
  });

  it("follows a controlled value", () => {
    const { rerender } = render(<ColorPicker variant="inline" value="#E0502A" />);
    expect(hex()).toHaveValue("#E0502A");
    rerender(<ColorPicker variant="inline" value="#2f6fb0" />);
    expect(hex()).toHaveValue("#2F6FB0");
  });

  it("shows the eyedropper only where the browser has one", async () => {
    const { unmount } = render(<ColorPicker variant="inline" />);
    expect(screen.queryByRole("button", { name: "Pick a colour from the screen" })).toBeNull();
    unmount();
    const open = vi.fn().mockResolvedValue({ sRGBHex: "#2f6fb0" });
    (window as { EyeDropper?: unknown }).EyeDropper = class {
      open = open;
    };
    const onValueChange = vi.fn();
    render(<ColorPicker variant="inline" onValueChange={onValueChange} />);
    const button = await screen.findByRole("button", { name: "Pick a colour from the screen" });
    await act(async () => {
      await userEvent.click(button);
    });
    await waitFor(() => expect(onValueChange).toHaveBeenLastCalledWith("#2F6FB0"));
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <ColorPicker aria-label="Accent" defaultValue="#E0502A" />
        <ColorPicker
          variant="inline"
          aria-label="Overlay"
          defaultValue="#2F6FB0"
          alpha
          swatches={["#E0502A", "#2F6FB0"]}
          contrastAgainst="#FFFFFF"
        />
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
