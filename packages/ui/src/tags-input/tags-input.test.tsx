import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { TagsInput } from ".";

const tagsOf = () =>
  Array.from(document.querySelectorAll("[data-slot=tag]")).map((tag) => tag.textContent);

describe("US-CMP-09 TagsInput", () => {
  it("adds a tag with Enter and with a comma", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<TagsInput aria-label="Topics" onValueChange={onValueChange} />);
    const input = screen.getByRole("textbox", { name: "Topics" });
    await user.type(input, "react{Enter}");
    await user.type(input, "motion,");
    expect(tagsOf()).toEqual(["react", "motion"]);
    expect(onValueChange).toHaveBeenLastCalledWith(["react", "motion"]);
    expect(input).toHaveValue("");
  });

  it('adds three tags when "a, b, c" is pasted', async () => {
    const user = userEvent.setup();
    render(<TagsInput aria-label="Topics" />);
    await user.click(screen.getByRole("textbox", { name: "Topics" }));
    await user.paste("a, b, c");
    expect(tagsOf()).toEqual(["a", "b", "c"]);
    expect(screen.getByRole("textbox", { name: "Topics" })).toHaveValue("");
  });

  it("pastes text without commas into the input as it is", async () => {
    const user = userEvent.setup();
    render(<TagsInput aria-label="Topics" />);
    await user.click(screen.getByRole("textbox", { name: "Topics" }));
    await user.paste("design systems");
    expect(tagsOf()).toEqual([]);
    expect(screen.getByRole("textbox", { name: "Topics" })).toHaveValue("design systems");
  });

  it('shows "3 of 3 tags" at the limit and adds no more', async () => {
    const user = userEvent.setup();
    render(<TagsInput aria-label="Topics" max={3} defaultValue={["ui", "docs"]} />);
    expect(screen.getByText("2 of 3 tags")).toBeInTheDocument();
    const input = screen.getByRole("textbox", { name: "Topics" });
    await user.type(input, "cli{Enter}");
    expect(screen.getByText("3 of 3 tags")).toBeInTheDocument();
    expect(input).toHaveAccessibleDescription("3 of 3 tags");
    await user.type(input, "extra{Enter}");
    expect(tagsOf()).toEqual(["ui", "docs", "cli"]);
  });

  it('says "react" is already added for a duplicate, and keeps the text', async () => {
    const user = userEvent.setup();
    render(<TagsInput aria-label="Topics" defaultValue={["react", "tailwind"]} />);
    const input = screen.getByRole("textbox", { name: "Topics" });
    await user.type(input, "react{Enter}");
    expect(screen.getByText('"react" is already added')).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription('"react" is already added');
    expect(input).toHaveValue("react");
    expect(tagsOf()).toEqual(["react", "tailwind"]);
    expect(document.querySelector("[data-duplicate]")).toHaveTextContent("react");
    await user.type(input, "{Backspace}");
    expect(screen.queryByText('"react" is already added')).toBeNull();
  });

  it("shows the message validate returns and doesn't add the tag", async () => {
    const user = userEvent.setup();
    render(
      <TagsInput
        aria-label="Topics"
        validate={(tag) => (tag.length > 8 ? "Keep tags to 8 letters" : null)}
      />,
    );
    await user.type(screen.getByRole("textbox", { name: "Topics" }), "typography{Enter}");
    expect(screen.getByText("Keep tags to 8 letters")).toBeInTheDocument();
    expect(tagsOf()).toEqual([]);
  });

  it("removes the last tag with Backspace in the empty input", async () => {
    const user = userEvent.setup();
    render(<TagsInput aria-label="Topics" defaultValue={["react", "motion"]} />);
    await user.click(screen.getByRole("textbox", { name: "Topics" }));
    await user.keyboard("{Backspace}");
    expect(tagsOf()).toEqual(["react"]);
  });

  it("moves between tags with the arrow keys and removes the focused one", async () => {
    const user = userEvent.setup();
    render(<TagsInput aria-label="Topics" defaultValue={["ui", "docs", "cli"]} />);
    const input = screen.getByRole("textbox", { name: "Topics" });
    await user.click(input);
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("button", { name: "Remove cli" })).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("button", { name: "Remove docs" })).toHaveFocus();
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(input).toHaveFocus();
    await user.keyboard("{ArrowLeft}{ArrowLeft}{Delete}");
    expect(tagsOf()).toEqual(["ui", "cli"]);
    expect(screen.getByRole("button", { name: "Remove ui" })).toHaveFocus();
  });

  it("removes a tag with its remove button", async () => {
    const user = userEvent.setup();
    render(<TagsInput aria-label="Topics" defaultValue={["react", "motion"]} />);
    await user.click(screen.getByRole("button", { name: "Remove react" }));
    expect(tagsOf()).toEqual(["motion"]);
  });

  it("submits each tag under its name", () => {
    render(
      <form aria-label="Post">
        <TagsInput aria-label="Topics" name="topic" defaultValue={["react", "motion"]} />
      </form>,
    );
    const data = new FormData(screen.getByRole("form", { name: "Post" }) as HTMLFormElement);
    expect(data.getAll("topic")).toEqual(["react", "motion"]);
  });

  it("offers suggestions that aren't added yet", () => {
    render(
      <TagsInput aria-label="Topics" suggestions={["react", "vue"]} defaultValue={["react"]} />,
    );
    const input = screen.getByRole("combobox", { name: "Topics" });
    const list = document.getElementById(input.getAttribute("list") ?? "");
    expect(Array.from(list?.querySelectorAll("option") ?? []).map((o) => o.value)).toEqual(["vue"]);
  });

  it("is controlled by value", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { rerender } = render(
      <TagsInput aria-label="Topics" value={["a"]} onValueChange={onValueChange} />,
    );
    await user.type(screen.getByRole("textbox", { name: "Topics" }), "b{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(["a", "b"]);
    expect(tagsOf()).toEqual(["a"]);
    rerender(<TagsInput aria-label="Topics" value={["a", "b"]} onValueChange={onValueChange} />);
    expect(tagsOf()).toEqual(["a", "b"]);
  });

  it("uses each size's height and can be disabled", () => {
    const { container, rerender } = render(<TagsInput aria-label="Topics" size="sm" />);
    expect(container.querySelector("[data-slot=tags-input-group]")?.className).toMatch(
      /\bmin-h-control-sm\b/,
    );
    rerender(<TagsInput aria-label="Topics" disabled defaultValue={["a"]} />);
    expect(container.querySelector("[data-slot=tags-input-group]")?.className).toMatch(
      /\bmin-h-control\b/,
    );
    expect(screen.getByRole("textbox", { name: "Topics" })).toBeDisabled();
  });

  it("has no axe violations", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <>
        <TagsInput aria-label="Topics" defaultValue={["react", "tailwind"]} />
        <TagsInput aria-label="Labels" max={3} defaultValue={["ui", "docs", "cli"]} />
      </>,
    );
    await user.type(screen.getByRole("textbox", { name: "Topics" }), "react{Enter}");
    expect((await axe(container)).violations).toEqual([]);
  });
});
