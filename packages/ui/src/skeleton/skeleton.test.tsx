import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { Skeleton, SkeletonRegion } from ".";

describe("US-CMP-25 Skeleton", () => {
  it('marks the region aria-busy="true" while content is loading', () => {
    const { rerender } = render(
      <SkeletonRegion label="Loading members" data-testid="region">
        <Skeleton shape="circle" />
        <Skeleton lines={2} />
      </SkeletonRegion>,
    );
    const region = screen.getByTestId("region");
    expect(region).toHaveAttribute("aria-busy", "true");
    expect(region).toHaveTextContent("Loading members");
    rerender(
      <SkeletonRegion loading={false} label="Loading members" data-testid="region">
        <p>Asha Kumar</p>
      </SkeletonRegion>,
    );
    expect(region).toHaveAttribute("aria-busy", "false");
    expect(region).toHaveTextContent(/^Asha Kumar$/);
  });

  it("stops the shimmer with reduced motion", () => {
    render(<Skeleton data-testid="bone" />);
    const classes = screen.getByTestId("bone").className;
    expect(classes).toContain("after:animate-[kolam-shimmer_var(--duration-loop)_linear_infinite]");
    expect(classes).toContain("motion-reduce:after:animate-none");
    expect(classes).toContain("motion-reduce:after:hidden");
  });

  it("is hidden from screen readers and uses the skeleton colour", () => {
    render(<Skeleton data-testid="bone" />);
    expect(screen.getByTestId("bone")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByTestId("bone").className).toMatch(/\bbg-skeleton\b/);
  });

  it("takes the size and shape of the content it replaces", () => {
    const { rerender } = render(<Skeleton data-testid="bone" width={120} height="1rem" />);
    const bone = () => screen.getByTestId("bone");
    expect(bone().style.width).toBe("120px");
    expect(bone().style.height).toBe("1rem");
    rerender(<Skeleton data-testid="bone" shape="circle" />);
    expect(bone().className).toMatch(/\brounded-full\b/);
    rerender(<Skeleton data-testid="bone" shape="rect" />);
    expect(bone().className).toMatch(/\brounded-control\b/);
  });

  it("draws several lines with a shorter last line", () => {
    render(<Skeleton data-testid="bone" lines={3} />);
    const lines = screen.getByTestId("bone").querySelectorAll("span");
    expect(lines).toHaveLength(3);
    expect(lines[2]).toHaveStyle({ width: "60%" });
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <SkeletonRegion label="Loading members">
        <Skeleton shape="circle" />
        <Skeleton lines={3} />
      </SkeletonRegion>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
