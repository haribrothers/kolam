import { eachPrimitive } from "@internal/testing/primitives";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { PrimitivesProvider } from "../primitives";
import { implementations, Progress } from ".";

describe.each(eachPrimitive(implementations))("US-CMP-25 Progress (%s)", (primitive) => {
  const wrap = (ui: ReactNode) => <PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>;
  const renderIn = (ui: ReactNode) => render(wrap(ui));

  it("is a progressbar named by its label, with its value", () => {
    renderIn(<Progress value={64} label="Uploading" />);
    const bar = screen.getByRole("progressbar", { name: "Uploading" });
    expect(bar).toHaveAttribute("aria-valuenow", "64");
    expect(bar).toHaveAttribute("aria-valuemax", "100");
    expect(bar).toHaveAttribute("aria-valuetext", "64%");
    expect(screen.getByText("64%")).toBeInTheDocument();
  });

  it("announces the start and the end, not every percent", () => {
    const { container, rerender } = renderIn(<Progress value={0} label="Uploading" />);
    const status = container.querySelector("[role=status]") as HTMLElement;
    const heard = [status.textContent];
    for (const value of [8, 16, 32, 64, 96]) {
      rerender(wrap(<Progress value={value} label="Uploading" />));
      heard.push(status.textContent);
    }
    rerender(wrap(<Progress value={100} label="Uploading" />));
    heard.push(status.textContent);
    expect([...new Set(heard)]).toEqual(["Uploading started", "Uploading complete"]);
    expect(screen.getByRole("progressbar")).not.toHaveAttribute("aria-live");
    expect(screen.getByRole("progressbar").closest("[aria-live]")).toBeNull();
  });

  it("shows the success colour and a check when complete", () => {
    const { container } = renderIn(<Progress value={100} label="Uploaded" />);
    const indicator = container.querySelector("[data-slot=progress-indicator]") as HTMLElement;
    expect(indicator).toHaveAttribute("data-complete");
    expect(indicator.className).toMatch(/data-complete:bg-success/);
    expect(container.querySelector("[aria-hidden] svg")).not.toBeNull();
  });

  it("sweeps while indeterminate and moves slowly, not sweeping, with reduced motion", () => {
    const { container } = renderIn(<Progress label="Preparing export…" />);
    const bar = screen.getByRole("progressbar", { name: "Preparing export…" });
    expect(bar).not.toHaveAttribute("aria-valuenow");
    const sweep = container.querySelector("[data-slot=progress-sweep]") as HTMLElement;
    expect(sweep).toHaveAttribute("data-motion-essential");
    expect(sweep.className).toContain(
      "animate-[kolam-progress-sweep_var(--duration-loop)_var(--ease-in-out)_infinite]",
    );
    expect(sweep.className).toContain(
      "motion-reduce:animate-[kolam-progress-sweep_calc(var(--duration-loop)*3)_linear_infinite]",
    );
  });

  it("is 4, 6 and 8 px tall at sm, md and lg", () => {
    for (const [size, height] of [
      ["sm", "h-1"],
      ["md", "h-1.5"],
      ["lg", "h-2"],
    ] as const) {
      const { unmount } = renderIn(<Progress value={40} size={size} aria-label="Bar" />);
      const track = screen.getByRole("progressbar").matches("[data-slot=progress]")
        ? screen.getByRole("progressbar")
        : (document.querySelector("[data-slot=progress-indicator]")?.parentElement as HTMLElement);
      expect(track.className.split(" ")).toContain(height);
      unmount();
    }
  });

  it("splits the bar into equal steps", () => {
    const { container } = renderIn(<Progress value={50} segments={4} label="Step 2 of 4" />);
    const fills = [...container.querySelectorAll("[data-slot=progress-segment] > span")].map(
      (fill) => (fill as HTMLElement).style.width,
    );
    expect(fills).toEqual(["100%", "100%", "0%", "0%"]);
  });

  it("draws a ring for the circular variant", () => {
    const { container } = renderIn(<Progress variant="circular" value={25} label="Syncing" />);
    expect(screen.getByRole("progressbar", { name: "Syncing" })).toHaveAttribute(
      "aria-valuenow",
      "25",
    );
    expect(container.querySelectorAll("circle")).toHaveLength(2);
  });

  it("has no axe violations", async () => {
    const { container } = renderIn(
      <>
        <Progress value={64} label="Uploading" />
        <Progress label="Preparing export…" />
        <Progress value={40} aria-label="Storage" />
        <Progress value={50} segments={4} label="Step 2 of 4" />
        <Progress variant="circular" value={70} label="Syncing" />
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
