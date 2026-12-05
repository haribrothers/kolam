import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { AspectRatio } from ".";

/** The ratio a style's aspect-ratio holds, written as "w" or "w / h". */
function ratioOf(style: CSSStyleDeclaration) {
  const [w = Number.NaN, h = 1] = style.aspectRatio.split("/").map(Number);
  return w / h;
}

describe("US-CMP-27 AspectRatio", () => {
  it("sets the CSS aspect-ratio property from ratio, with no padding trick", () => {
    render(
      <AspectRatio ratio={16 / 9} data-testid="box">
        <img src="data:," alt="The team at the offsite" />
      </AspectRatio>,
    );
    const box = screen.getByTestId("box");
    expect(ratioOf(box.style)).toBeCloseTo(16 / 9, 5);
    expect(box.style.paddingBottom).toBe("");
    expect(box.className).toMatch(/w-full/);
    expect(box.className).toMatch(/\*:size-full/);
    expect(screen.getByRole("img", { name: "The team at the offsite" }).parentElement).toBe(box);
  });

  it("is square by default and keeps the caller's styles", () => {
    render(
      <AspectRatio data-testid="box" className="rounded-card" style={{ maxWidth: "50%" }}>
        <div />
      </AspectRatio>,
    );
    const box = screen.getByTestId("box");
    expect(ratioOf(box.style)).toBe(1);
    expect(box.style.maxWidth).toBe("50%");
    expect(box.className).toMatch(/rounded-card/);
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <AspectRatio ratio={4 / 3}>
        <img src="data:," alt="Map of the office" />
      </AspectRatio>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
