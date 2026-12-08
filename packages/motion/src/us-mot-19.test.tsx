import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import manifest from "../package.json";
import * as motion from "./index";
import { Motion, MotionList } from "./index";
import { MotionPresence } from "./presence";

afterEach(() => {
  vi.restoreAllMocks();
});

function Card({ shown }: { shown: boolean }) {
  return (
    <MotionPresence>
      {shown && (
        <Motion key="card" preset="fade-up" exit="fade-out" data-testid="card">
          <button type="button">Archive</button>
        </Motion>
      )}
    </MotionPresence>
  );
}

function Rows({ ids }: { ids: number[] }) {
  return (
    <MotionPresence>
      <MotionList as="ul" preset="fade-up" exit="fade-out" aria-label="Orders">
        {ids.map((id) => (
          <li key={id}>Order {id}</li>
        ))}
      </MotionList>
    </MotionPresence>
  );
}

describe("US-MOT-19", () => {
  it("keeps a removed child while its exit plays, hidden from assistive tech, then removes it", async () => {
    const { rerender, container } = render(<Card shown />);
    const card = screen.getByTestId("card");
    expect(card).not.toHaveAttribute("data-motion-exit");
    expect((await axe(container)).violations).toEqual([]);
    rerender(<Card shown={false} />);
    // The same element, from the moment its exit starts.
    expect(screen.getByTestId("card")).toBe(card);
    expect(card).toHaveAttribute("data-motion-exit", "fade-out");
    expect(card).toHaveAttribute("aria-hidden", "true");
    expect(card).toHaveAttribute("inert");
    await waitFor(() => expect(card).not.toBeInTheDocument());
  });

  it("removes a child with no exit at once", () => {
    const { rerender } = render(
      <MotionPresence>
        <Motion key="a" preset="fade" data-testid="plain">
          A
        </Motion>
      </MotionPresence>,
    );
    rerender(<MotionPresence>{null}</MotionPresence>);
    expect(screen.queryByTestId("plain")).toBeNull();
  });

  it("keeps a leaving row in its place in a list, and the rows around it as they are", async () => {
    const { rerender } = render(<Rows ids={[1, 2, 3, 4]} />);
    rerender(<Rows ids={[1, 4]} />);
    const rows = screen.getAllByText(/Order/);
    expect(rows.map((row) => row.textContent)).toEqual([
      "Order 1",
      "Order 2",
      "Order 3",
      "Order 4",
    ]);
    expect(rows.map((row) => row.getAttribute("data-motion-exit"))).toEqual([
      null,
      "fade-out",
      "fade-out",
      null,
    ]);
    // Rows still there stay in the accessibility tree.
    expect(screen.getAllByRole("listitem", { hidden: false })).toHaveLength(2);
    await waitFor(() => expect(screen.getAllByText(/Order/)).toHaveLength(2));
    expect(screen.getByRole("list", { name: "Orders" }).children).toHaveLength(2);
  });

  it("puts the side slide-out leaves toward on the element", () => {
    render(
      <>
        <Motion preset="slide-out" to="top" data-testid="top">
          A
        </Motion>
        <Motion preset="slide-out" data-testid="default">
          B
        </Motion>
      </>,
    );
    expect(screen.getByTestId("top")).toHaveAttribute("data-motion-to", "top");
    // inline-end is the default, set in the CSS.
    expect(screen.getByTestId("default")).not.toHaveAttribute("data-motion-to");
  });

  it("warns in development when an exit has no MotionPresence to wait in", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <Motion preset="fade" exit="scale-out">
        Card
      </Motion>,
    );
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("Wrap it in MotionPresence to play its exit."),
    );
  });

  it("ships MotionPresence on its own subpath, not in the main entry", () => {
    expect(manifest.exports["./presence"]).toEqual({
      types: "./dist/presence.d.ts",
      default: "./dist/presence.js",
    });
    expect("MotionPresence" in motion).toBe(false);
    expect(manifest.sideEffects).toEqual(["./dist/styles.css"]);
  });
});
