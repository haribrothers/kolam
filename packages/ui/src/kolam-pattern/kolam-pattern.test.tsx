import { MotionConfig } from "@kolamui/motion";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { kolamPatterns } from "../../system/kolam";
import { observeScreen, systemReduces } from "../../test/effects";
import { EmptyState } from "../empty-state";
import { KolamPattern } from ".";

afterEach(() => observeScreen.reset());

const pattern = (id = "pattern") => screen.getByTestId(id);
const line = (id = "pattern") => pattern(id).querySelector("path[pathLength]") as SVGPathElement;

describe("US-MOT-13 KolamPattern", () => {
  it.each(["lotus", "sikku", "wave"] as const)(
    "draws the %s on its pulli dots, as one continuous line",
    (name) => {
      render(<KolamPattern name={name} data-testid="pattern" />);
      expect(pattern()).toHaveAttribute("data-pattern", name);
      expect(pattern().querySelectorAll("circle")).toHaveLength(kolamPatterns[name].dots.length);
      expect(line().getAttribute("d")).toBe(kolamPatterns[name].line);
      // A single subpath, so a part-drawn line draws in every browser.
      expect(line().getAttribute("d")?.match(/M/g)).toHaveLength(1);
    },
  );

  it("draws the lotus by default, dots in the foreground colour and the line in the accent", () => {
    render(<KolamPattern data-testid="pattern" />);
    expect(pattern()).toHaveAttribute("data-pattern", "lotus");
    expect(pattern().querySelector("g")?.getAttribute("class")).toContain("fill-foreground");
    expect(pattern().style.getPropertyValue("--k-line")).toBe("var(--accent)");
    expect(line().getAttribute("class")).toContain("stroke-(--k-line)");
  });

  it("takes a theme colour for its line", () => {
    render(<KolamPattern lineColor="chart-4" data-testid="pattern" />);
    expect(pattern().style.getPropertyValue("--k-line")).toBe("var(--chart-4, var(--accent))");
  });

  it("is always hidden from screen readers", async () => {
    const { container } = render(
      <EmptyState
        art={<KolamPattern name="lotus" unfinished data-testid="pattern" />}
        title="No projects yet"
        description="Start one and it will show here."
      />,
    );
    expect(pattern()).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("No projects yet")).toBeVisible();
    expect((await axe(container)).violations).toEqual([]);
  });

  it("with animate, traces once over --duration-trace and stays drawn", () => {
    render(<KolamPattern name="sikku" animate data-testid="pattern" />);
    expect(pattern()).toHaveAttribute("data-tracing", "");
    const classes = line().getAttribute("class") ?? "";
    expect(classes).toContain(
      "group-data-tracing/kolam-pattern:animate-[kolam-pattern-trace_var(--duration-trace)_var(--ease-in-out)_both]",
    );
    // Once, not on a loop: it ends drawn.
    expect(classes).not.toContain("infinite");
    expect(document.querySelector("style")?.textContent).toContain(
      "@keyframes kolam-pattern-trace{from{stroke-dashoffset:var(--k-share)}to{stroke-dashoffset:0}}",
    );
  });

  it("without animate, shows the pattern drawn", () => {
    render(<KolamPattern data-testid="pattern" />);
    expect(pattern()).not.toHaveAttribute("data-tracing");
    expect(pattern().style.getPropertyValue("--k-share")).toBe("1");
  });

  it("with unfinished, draws a quarter of its line and stops there, over the whole line in a quiet colour", () => {
    render(<KolamPattern name="lotus" unfinished data-testid="pattern" />);
    expect(pattern().style.getPropertyValue("--k-share")).toBe("0.25");
    expect(line().getAttribute("class")).toContain("[stroke-dasharray:var(--k-share)_1]");
    const track = pattern().querySelector("path:not([pathLength])");
    expect(track?.getAttribute("d")).toBe(kolamPatterns.lotus.line);
    expect(track?.getAttribute("class")).toContain("stroke-border");
  });

  it("plays only the first animated pattern on a page; later ones render already drawn", () => {
    const { unmount } = render(
      <>
        <KolamPattern name="lotus" animate data-testid="first" />
        <KolamPattern name="sikku" animate data-testid="second" />
        <KolamPattern name="wave" animate data-testid="third" />
      </>,
    );
    expect(pattern("first")).toHaveAttribute("data-tracing", "");
    expect(pattern("second")).not.toHaveAttribute("data-tracing");
    expect(pattern("third")).not.toHaveAttribute("data-tracing");
    // Another that mounts while the first is on the page renders drawn too.
    const later = render(<KolamPattern animate data-testid="later" />);
    expect(pattern("later")).not.toHaveAttribute("data-tracing");
    later.unmount();
    unmount();
    // Once it has gone (a new page, or the playground's Replay), the next one traces.
    render(<KolamPattern animate data-testid="next" />);
    expect(pattern("next")).toHaveAttribute("data-tracing", "");
  });

  it("shows its final frame at once with reduced motion, and takes no trace from the page", () => {
    systemReduces(true);
    const { unmount } = render(<KolamPattern animate unfinished data-testid="pattern" />);
    expect(pattern()).toHaveAttribute("data-still", "");
    expect(pattern()).not.toHaveAttribute("data-tracing");
    expect(line().getAttribute("class")).toContain("group-data-still/kolam-pattern:animate-none");
    expect(line().getAttribute("class")).toContain("motion-reduce:animate-none");
    unmount();
    systemReduces(false);
    render(
      <>
        <MotionConfig reducedMotion="always">
          <KolamPattern animate data-testid="still" />
        </MotionConfig>
        <KolamPattern animate data-testid="moving" />
      </>,
    );
    expect(pattern("still")).toHaveAttribute("data-still", "");
    expect(pattern("moving")).toHaveAttribute("data-tracing", "");
  });
});
