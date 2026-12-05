import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Sortable, SortableItem, type SortableProps } from ".";

// jsdom has no layout: each item is a 200 × 36 px row, 44 px below the one before it.
beforeEach(() => {
  Element.prototype.scrollIntoView ??= () => {};
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const item = this.closest("[data-slot=sortable-item]");
    const index = item ? Array.from(item.parentElement?.children ?? []).indexOf(item) : 0;
    const top = index * 44;
    return {
      x: 0,
      y: top,
      top,
      left: 0,
      width: 200,
      height: 36,
      right: 200,
      bottom: top + 36,
      toJSON: () => ({}),
    } as DOMRect;
  });
});
afterEach(() => vi.restoreAllMocks());

const initial = [
  { id: "design", label: "Design" },
  { id: "build", label: "Build" },
  { id: "launch", label: "Launch" },
];

function Tasks({ onReorder, ...props }: Partial<SortableProps>) {
  const [tasks, setTasks] = useState(initial);
  return (
    <Sortable
      aria-label="Tasks"
      items={tasks}
      onReorder={(ids) => {
        onReorder?.(ids);
        setTasks(ids.flatMap((id) => tasks.filter((task) => task.id === id)));
      }}
      {...props}
    >
      {tasks.map((task) => (
        <SortableItem key={task.id} id={task.id}>
          {task.label}
        </SortableItem>
      ))}
    </Sortable>
  );
}

const item = (name: string) => screen.getByRole("button", { name });
const order = () =>
  within(screen.getByRole("list", { name: "Tasks" }))
    .getAllByRole("listitem")
    .map((li) => li.textContent);
const status = () => document.querySelector("[data-slot=sortable-status]");

/** Lets dnd-kit's keyboard sensor finish measuring between key presses. */
async function press(user: ReturnType<typeof userEvent.setup>, key: string) {
  await user.keyboard(key);
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe("US-CMP-30 Sortable", () => {
  it("lists the items in order, each one focusable", () => {
    render(<Tasks />);
    expect(order()).toEqual(["Design", "Build", "Launch"]);
    expect(item("Build")).toHaveAttribute("tabindex", "0");
    expect(item("Build")).toHaveAttribute("aria-roledescription", "sortable");
  });

  it('picks up "Build" with Space and announces it', async () => {
    const user = userEvent.setup();
    render(<Tasks />);
    item("Build").focus();
    await press(user, " ");
    expect(status()).toHaveTextContent("Picked up Build. Use arrows, Space to drop.");
    expect(status()).toHaveAttribute("aria-live", "assertive");
  });

  it("moves it up and drops it with Space, announcing the new position", async () => {
    const user = userEvent.setup();
    const onReorder = vi.fn();
    render(<Tasks onReorder={onReorder} />);
    item("Build").focus();
    await press(user, " ");
    await press(user, "{ArrowUp}");
    await press(user, " ");
    expect(onReorder).toHaveBeenCalledWith(["build", "design", "launch"]);
    expect(status()).toHaveTextContent("Build moved to position 1 of 3.");
    expect(order()).toEqual(["Build", "Design", "Launch"]);
  });

  it("puts the item back where it was on Escape", async () => {
    const user = userEvent.setup();
    const onReorder = vi.fn();
    render(<Tasks onReorder={onReorder} />);
    item("Build").focus();
    await press(user, " ");
    await press(user, "{ArrowDown}");
    await press(user, "{Escape}");
    expect(onReorder).not.toHaveBeenCalled();
    expect(order()).toEqual(["Design", "Build", "Launch"]);
    expect(status()).toHaveTextContent("Build is back in position 2 of 3.");
  });

  it("moves an item with two clicks, without dragging", async () => {
    const user = userEvent.setup();
    const onReorder = vi.fn();
    render(<Tasks onReorder={onReorder} />);
    await user.click(item("Launch"));
    expect(status()).toHaveTextContent(
      "Picked up Launch. Click the item whose place it takes, or press Escape.",
    );
    expect(item("Launch")).toHaveAttribute("aria-pressed", "true");
    await user.click(item("Design"));
    expect(onReorder).toHaveBeenCalledWith(["launch", "design", "build"]);
    expect(order()).toEqual(["Launch", "Design", "Build"]);
    expect(status()).toHaveTextContent("Launch moved to position 1 of 3.");
    expect(item("Launch")).not.toHaveAttribute("aria-pressed");
  });

  it("puts a clicked item back on a second click or Escape", async () => {
    const user = userEvent.setup();
    const onReorder = vi.fn();
    render(<Tasks handle onReorder={onReorder} />);
    await user.click(screen.getByRole("button", { name: "Move Build" }));
    await user.click(screen.getByRole("button", { name: "Move Build" }));
    expect(status()).toHaveTextContent("Cancelled. Build is back in position 2 of 3.");
    await user.click(screen.getByRole("button", { name: "Move Design" }));
    await user.keyboard("{Escape}");
    expect(status()).toHaveTextContent("Cancelled. Design is back in position 1 of 3.");
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("drags by a named grip button in handle mode", () => {
    render(<Tasks handle />);
    expect(screen.getByRole("button", { name: "Move Build" })).toHaveAttribute(
      "aria-roledescription",
      "sortable",
    );
    expect(screen.queryByRole("button", { name: "Build" })).toBeNull();
  });

  it("lays out as a row or a grid", () => {
    const { rerender } = render(<Tasks orientation="horizontal" />);
    expect(screen.getByRole("list").className).toMatch(/flex-row/);
    rerender(<Tasks orientation="grid" />);
    expect(screen.getByRole("list").className).toMatch(/\bgrid\b/);
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <Tasks />
        <Sortable aria-label="Palette" handle items={initial} onReorder={() => {}}>
          {initial.map((task) => (
            <SortableItem key={task.id} id={task.id} label={task.label}>
              {task.label}
            </SortableItem>
          ))}
        </Sortable>
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
