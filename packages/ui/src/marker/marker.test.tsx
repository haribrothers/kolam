import { eachPrimitive } from "@internal/testing";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Avatar } from "../avatar";
import { Button } from "../button";
import { PrimitivesProvider } from "../primitives";
import { Marker } from ".";
import { MarkerDemo } from "./marker.demo";
import { MarkerStates } from "./marker.states";
import { MarkerThreadDemo } from "./marker.thread.demo";

const root = (container: HTMLElement) =>
  container.querySelector("[data-slot=marker]") as HTMLElement;
const label = (container: HTMLElement) =>
  container.querySelector("[data-slot=marker-label]") as HTMLElement;

afterEach(() => vi.useRealTimers());

// Marker has no primitive of its own; its avatar is the installed one.
describe.each(eachPrimitive({ "base-ui": Marker, radix: Marker }))(
  "US-CMP-47 Marker (%s)",
  (primitive) => {
    const renderIn = (ui: ReactNode) =>
      render(<PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>);

    it("shows a running status with a spinner and a shimmering label in a polite status region", () => {
      const { container } = renderIn(
        <Marker variant="status" state="running" label="Searching the docs…" />,
      );
      const status = screen.getByRole("status");
      expect(status).toBe(root(container));
      expect(status).toHaveTextContent("Searching the docs…");
      expect(status).toHaveAttribute("data-state", "running");
      // The spinner shows but is not a second status region.
      const spinner = status.querySelector("[data-slot=spinner]") as HTMLElement;
      expect(spinner).not.toBeNull();
      expect(spinner).not.toHaveAttribute("role");
      expect(screen.getAllByRole("status")).toHaveLength(1);
      // The shimmer is the skeleton's sheen, one sweep per --duration-loop, clipped to the label.
      const classes = label(container).className;
      expect(classes).toMatch(/\boverflow-hidden\b/);
      expect(classes).toContain(
        "after:animate-[kolam-shimmer_var(--duration-loop)_linear_infinite]",
      );
    });

    it("stops the shimmer with reduced motion and turns the spinner 3× slower", () => {
      const { container } = renderIn(
        <Marker variant="status" state="running" label="Searching the docs…" />,
      );
      const classes = label(container).className;
      expect(classes).toMatch(/motion-reduce:after:hidden/);
      expect(classes).toMatch(/motion-reduce:after:animate-none/);
      expect(root(container).className).toMatch(/\btext-muted-foreground\b/);
      const icon = container.querySelector("[data-slot=spinner] svg") as SVGElement;
      const turn = icon.getAttribute("class") ?? "";
      expect(turn).toContain("animate-[kolam-spin_calc(var(--duration-slower)*2)_linear_infinite]");
      expect(turn).toContain(
        "motion-reduce:animate-[kolam-spin_calc(var(--duration-slower)*6)_linear_infinite]",
      );
    });

    it("replaces the spinner with a check in the success colour when done, in the same row", () => {
      const { container, rerender } = renderIn(
        <Marker variant="status" state="running" label="Searching the docs…" />,
      );
      const before = root(container);
      rerender(
        <PrimitivesProvider value={primitive}>
          <Marker variant="status" state="done" label="Searched 12 pages in 2.4 s" />
        </PrimitivesProvider>,
      );
      expect(root(container)).toBe(before);
      expect(container.querySelectorAll("[data-slot=marker]")).toHaveLength(1);
      expect(screen.getByRole("status")).toHaveTextContent("Searched 12 pages in 2.4 s");
      expect(container.querySelector("[data-slot=spinner]")).toBeNull();
      const icon = container.querySelector("[data-slot=marker-icon]") as HTMLElement;
      expect(icon.querySelector("svg")).not.toBeNull();
      expect(icon.className).toMatch(/\btext-success-text\b/);
      // Done text no longer shimmers.
      expect(label(container).className).not.toMatch(/kolam-shimmer/);
    });

    it("draws a separator with a line either side, named by its label", () => {
      const { container } = renderIn(<Marker variant="separator" label="Today" />);
      const separator = screen.getByRole("separator", { name: "Today" });
      expect(separator).toBe(root(container));
      const lines = separator.querySelectorAll("[data-slot=marker-line]");
      expect(lines).toHaveLength(2);
      expect(lines[0]?.nextElementSibling).toBe(label(container));
      expect(label(container).nextElementSibling).toBe(lines[1]);
      for (const line of lines) expect(line.className).toMatch(/\bbg-border\b/);
      // Separator text is 12 px.
      expect(separator.className).toMatch(/\btext-xs\b/);
    });

    it("draws an accent separator in the accent text and line colours", () => {
      const { container } = renderIn(
        <Marker variant="separator" tone="accent" label="3 new messages" />,
      );
      expect(screen.getByRole("separator", { name: "3 new messages" })).toBeInTheDocument();
      expect(label(container).className).toMatch(/\btext-accent-text\b/);
      for (const line of container.querySelectorAll("[data-slot=marker-line]")) {
        expect(line.className).toMatch(/\bbg-accent\b/);
      }
    });

    it("shows a note with a 20 px avatar, muted text and the name in the foreground colour", () => {
      const { container } = renderIn(
        <Marker
          variant="note"
          icon={<Avatar size="xs" name="Asha Kumar" />}
          label={
            <>
              <b>Asha Kumar</b> joined the chat · 10:31
            </>
          }
        />,
      );
      const marker = root(container);
      expect(marker).toHaveTextContent("Asha Kumar joined the chat · 10:31");
      expect(marker.className).toMatch(/\btext-muted-foreground\b/);
      expect(marker.querySelector("[data-slot=avatar]")?.className).toMatch(/\bsize-5\b/);
      expect(label(container).className).toMatch(/\[&_b\]:text-foreground/);
      expect(screen.queryByRole("status")).toBeNull();
    });

    it("makes only the action a Tab stop on a bordered row, and nothing without an action", async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();
      const { unmount } = renderIn(
        <>
          <button type="button">Before</button>
          <Marker
            variant="bordered"
            label="Earlier messages were summarised to keep the reply fast."
            action={
              <Button variant="ghost" size="sm" onClick={onClick}>
                Show summary
              </Button>
            }
          />
          <button type="button">After</button>
        </>,
      );
      await user.tab();
      await user.tab();
      expect(screen.getByRole("button", { name: "Show summary" })).toHaveFocus();
      await user.keyboard("{Enter}");
      expect(onClick).toHaveBeenCalledTimes(1);
      await user.tab();
      expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
      unmount();

      renderIn(
        <>
          <button type="button">Before</button>
          <Marker variant="status" state="running" label="Searching the docs…" />
          <Marker variant="separator" label="Today" />
          <Marker variant="note" label="Asha Kumar joined the chat" />
          <Marker variant="bordered" label="Earlier messages were summarised." />
          <button type="button">After</button>
        </>,
      );
      await user.tab();
      await user.tab();
      expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
    });

    it("draws a bordered row on the surface with a 1 px border and 10 px corners", () => {
      const { container } = renderIn(
        <Marker variant="bordered" label="Earlier messages were summarised." />,
      );
      const classes = root(container).className;
      for (const name of ["rounded-overlay", "border", "border-border", "bg-surface"]) {
        expect(classes).toMatch(new RegExp(`(^|\\s)${name}(\\s|$)`));
      }
    });

    it("turns from running to done in place in the thread example", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const { container } = renderIn(<MarkerThreadDemo />);
      const status = screen.getByRole("status");
      expect(status).toHaveTextContent("Searching the docs…");
      await act(async () => {
        vi.advanceTimersByTime(2500);
      });
      expect(screen.getByRole("status")).toBe(status);
      expect(status).toHaveTextContent("Searched 12 pages in 2.4 s");
      expect(container.querySelectorAll("[role=status][data-slot=marker]")).toHaveLength(1);
    });

    it("puts a separator's action beside it on the same row, where assistive tech can reach it", async () => {
      const onRestore = vi.fn();
      const { container } = renderIn(
        <Marker
          variant="separator"
          label="Checkpoint · before 3 files changed"
          action={<Button onClick={onRestore}>Restore</Button>}
        />,
      );
      const line = screen.getByRole("separator", { name: "Checkpoint · before 3 files changed" });
      const button = screen.getByRole("button", { name: "Restore" });
      expect(root(container)).toContainElement(line);
      expect(root(container)).toContainElement(button);
      expect(line).not.toContainElement(button);
      await userEvent.click(button);
      expect(onRestore).toHaveBeenCalledOnce();
      expect((await axe(container)).violations).toEqual([]);
    });

    it("has no axe violations on the demos and the states sheet", async () => {
      for (const ui of [
        <MarkerDemo key="d" />,
        <MarkerThreadDemo key="t" />,
        <MarkerStates key="s" />,
      ]) {
        const { container, unmount } = renderIn(ui);
        expect((await axe(container)).violations).toEqual([]);
        unmount();
      }
    });
  },
);
