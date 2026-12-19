import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Dashboard01 } from "../blocks/dashboard-01/dashboard-01";
import { longAgo, shortAgo } from "../blocks/dashboard-01/format";

const chart = () => screen.getByRole("img", { name: /^Revenue by day/ });
const legend = () =>
  within(screen.getByRole("list", { name: "Revenue, series" }))
    .getAllByRole("listitem")
    .map((item) => item.textContent);
const panel = (title: string) => {
  const found = screen
    .getByRole("heading", { level: 2, name: title })
    .closest<HTMLElement>("[data-slot=card]");
  if (!found) throw new Error(`There is no card ${title}.`);
  return found;
};

describe("US-BLK-33 Revenue, plan mix, customers and activity", () => {
  it("hides the previous period and its legend entry without Compare, and shows them with it", async () => {
    render(<Dashboard01 />);
    expect(chart()).toBeInTheDocument();
    expect(legend()).toEqual(["This period", "Previous"]);
    const compare = screen.getByRole("switch", { name: "Compare" });
    await userEvent.click(compare);
    expect(legend()).toEqual(["This period"]);
    await userEvent.click(compare);
    expect(legend()).toEqual(["This period", "Previous"]);
  });

  it("splits the revenue by plan, with the total in the middle", () => {
    render(<Dashboard01 />);
    const plans = panel("Revenue by plan");
    expect(plans).toHaveTextContent("$84.2k");
    expect(plans).toHaveTextContent("Total");
    const rows = [...plans.querySelectorAll("[data-slot=donut-chart] li")].map((row) =>
      row.textContent?.replace(/\s+/g, " ").trim(),
    );
    expect(rows.map((row) => row?.replace(/ /g, ""))).toEqual([
      "Pro$48,84258%",
      "Team$28,63134%",
      "Starter$6,7378%",
    ]);
  });

  it("lists the customers, with the change's sign and tone", () => {
    render(<Dashboard01 />);
    const table = screen.getByRole("table", { name: "Top customers" });
    const [head, ...rows] = within(table).getAllByRole("row");
    expect(
      within(head as HTMLElement)
        .getAllByRole("columnheader")
        .map((el) => el.textContent),
    ).toEqual(["Customer", "Plan", "MRR", "Change"]);
    const changes = rows.map((row) => within(row).getAllByRole("cell").at(-1) as HTMLElement);
    expect(changes.map((cell) => cell.textContent)).toEqual([
      "+$2,940",
      "+$980",
      "0",
      "+$49",
      "−$49",
    ]);
    expect(
      changes.map(
        (cell) => /text-(success-text|danger-text|muted-foreground)/.exec(cell.className)?.[1],
      ),
    ).toEqual(["success-text", "success-text", "muted-foreground", "success-text", "danger-text"]);
    expect(rows[0]).toHaveTextContent("Northwind Labs");
    expect(rows[0]).toHaveTextContent("Team · 120 seats");
    expect(rows[0]).toHaveTextContent("$11,880");
    expect(within(panel("Top customers")).getByRole("link", { name: "View all" })).toHaveAttribute(
      "href",
      "/customers",
    );
  });

  it("lists four events with short times, read out in words", () => {
    render(<Dashboard01 />);
    const activity = panel("Recent activity");
    const items = [...activity.querySelectorAll<HTMLElement>("[data-slot=item]")];
    expect(items).toHaveLength(4);
    expect(
      items.map((item) => item.querySelector("span[aria-hidden]:not([style])")?.textContent),
    ).toEqual(["2h", "5h", "1d", "1d"]);
    expect(activity).toHaveTextContent("2 hours ago");
    expect(activity).toHaveTextContent("1 day ago");
  });

  it("writes times from a minute ago to days ago", () => {
    expect([0.2, 1, 23, 24, 49].map(shortAgo)).toEqual(["1h", "1h", "23h", "1d", "2d"]);
    expect([1, 5, 24, 72].map(longAgo)).toEqual([
      "1 hour ago",
      "5 hours ago",
      "1 day ago",
      "3 days ago",
    ]);
  });
});
