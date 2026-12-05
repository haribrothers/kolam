import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { Button } from "../button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from ".";

function Plan(props: Parameters<typeof Card>[0]) {
  return (
    <Card data-testid="card" {...props}>
      <CardHeader>
        <CardTitle>Team plan</CardTitle>
        <CardAction>Popular</CardAction>
        <CardDescription>Up to 10 people, one-time payment.</CardDescription>
      </CardHeader>
      <CardContent>Everything in Solo.</CardContent>
      <CardFooter>
        <Button size="sm">Choose</Button>
        <Button size="sm" variant="ghost">
          Compare
        </Button>
      </CardFooter>
    </Card>
  );
}

describe("US-CMP-27 Card", () => {
  it("is flat by default: surface, a 1 px border, card corners and no shadow", () => {
    render(<Plan />);
    const card = screen.getByTestId("card");
    expect(card.className).toMatch(/\bbg-surface\b/);
    expect(card.className).toMatch(/(^| )border( |$)/);
    expect(card.className).toMatch(/\bborder-border\b/);
    expect(card.className).toMatch(/\brounded-card\b/);
    expect(card.className).not.toMatch(/(^| )(shadow|ring)-/);
  });

  it("drops the border and takes the larger corners in the inset layout style", () => {
    render(<Plan />);
    const card = screen.getByTestId("card");
    expect(card.className).toMatch(/inset:rounded-3xl/);
    expect(card.className).toMatch(/inset:border-0/);
  });

  it("pads by the density token, or 12, 16 and 24 px with a size", () => {
    const { rerender } = render(<Plan />);
    expect(screen.getByTestId("card").className).toMatch(/\[--card-pad:var\(--card-padding\)\]/);
    expect(screen.getByTestId("card").className).toMatch(/p-\(--card-pad\)/);
    rerender(<Plan padding="sm" />);
    expect(screen.getByTestId("card").className).toMatch(/\[--card-pad:--spacing\(3\)\]/);
    rerender(<Plan padding="lg" />);
    expect(screen.getByTestId("card").className).toMatch(/\[--card-pad:--spacing\(6\)\]/);
  });

  it("shows a 1.5 px primary ring when selected", () => {
    render(<Plan selected />);
    const card = screen.getByTestId("card");
    expect(card).toHaveAttribute("data-selected");
    expect(card.className).toMatch(/ring-\[1\.5px\]/);
    expect(card.className).toMatch(/\bring-primary\b/);
  });

  it("with href is one link named by its title, and inner buttons are separate Tab stops", async () => {
    const user = userEvent.setup();
    render(<Plan href="/pricing/team" />);
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAccessibleName("Team plan");
    expect(links[0]).toHaveAttribute("href", "/pricing/team");
    await user.tab();
    expect(links[0]).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Choose" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Compare" })).toHaveFocus();
  });

  it("has no link without href", () => {
    render(<Plan />);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("renders as another element with render, or as its child with asChild", () => {
    render(
      <>
        <Card render={<article aria-label="Rendered" />}>One</Card>
        <Card asChild>
          <section aria-label="Child">Two</section>
        </Card>
      </>,
    );
    expect(screen.getByRole("article", { name: "Rendered" }).className).toMatch(/rounded-card/);
    expect(screen.getByRole("region", { name: "Child" }).className).toMatch(/rounded-card/);
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <Plan />
        <Plan href="/pricing/team" selected />
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
