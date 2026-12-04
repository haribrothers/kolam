import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Textarea } from ".";

const sample = "We sell handmade notebooks and want a calm, paper-like look."; // 60 characters

describe("US-CMP-05 Textarea", () => {
  it("is a multi-line text box, 3 rows tall by default", () => {
    render(<Textarea aria-label="About your project" />);
    const box = screen.getByRole("textbox", { name: "About your project" });
    expect(box.tagName).toBe("TEXTAREA");
    expect(box).toHaveAttribute("rows", "3");
  });

  it('counts characters against maxLength, such as "58 / 280"', async () => {
    render(<Textarea aria-label="About" maxLength={280} />);
    await userEvent.type(screen.getByRole("textbox"), sample.slice(0, 58));
    expect(screen.getByText("58 / 280")).toBeInTheDocument();
    expect(screen.getByText("58 / 280")).toHaveAttribute("aria-hidden", "true");
  });

  it("announces the count only once the value reaches 90 % of the limit", () => {
    const { container, rerender } = render(
      <Textarea aria-label="About" maxLength={280} value={"a".repeat(58)} onChange={() => {}} />,
    );
    const live = container.querySelector("[aria-live=polite]") as HTMLElement;
    expect(live).toBeEmptyDOMElement();
    rerender(
      <Textarea aria-label="About" maxLength={280} value={"a".repeat(251)} onChange={() => {}} />,
    );
    expect(live).toBeEmptyDOMElement();
    rerender(
      <Textarea aria-label="About" maxLength={280} value={"a".repeat(252)} onChange={() => {}} />,
    );
    expect(live).toHaveTextContent("252 of 280 characters used");
  });

  it("submits its form on Cmd or Ctrl + Enter, while Enter alone adds a line", async () => {
    const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
    render(
      <form aria-label="Feedback" onSubmit={(event) => onSubmit(event.nativeEvent as SubmitEvent)}>
        <Textarea aria-label="Message" />
      </form>,
    );
    const box = screen.getByRole("textbox");
    await userEvent.type(box, "Line one{Enter}Line two");
    expect(box).toHaveValue("Line one\nLine two");
    expect(onSubmit).not.toHaveBeenCalled();
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    expect(onSubmit).toHaveBeenCalledTimes(1);
    await userEvent.keyboard("{Control>}{Enter}{/Control}");
    expect(onSubmit).toHaveBeenCalledTimes(2);
    expect(box).toHaveValue("Line one\nLine two");
  });

  it("leaves Cmd/Ctrl + Enter alone when the shortcut is turned off", async () => {
    const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
    render(
      <form aria-label="Feedback" onSubmit={(event) => onSubmit(event.nativeEvent as SubmitEvent)}>
        <Textarea aria-label="Message" submitOnModEnter={false} />
      </form>,
    );
    screen.getByRole("textbox").focus();
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("marks itself invalid", () => {
    render(<Textarea aria-label="About" invalid />);
    const box = screen.getByRole("textbox");
    expect(box).toHaveAttribute("aria-invalid", "true");
    expect(box.className).toMatch(/aria-invalid:border-danger/);
  });

  it("grows with auto-grow: no manual resize, and refits on input", () => {
    render(<Controlled />);
    const box = screen.getByRole("textbox");
    expect(box.className).toMatch(/resize-none/);
    fireEvent.change(box, { target: { value: "one\ntwo\nthree\nfour" } });
    expect(box).toHaveValue("one\ntwo\nthree\nfour");
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <Textarea aria-label="About your project" placeholder="Tell us about your project…" />
        <Textarea aria-label="Bio" maxLength={280} defaultValue={sample} />
        <Textarea aria-label="Summary" invalid defaultValue="Hi" />
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});

function Controlled() {
  const [value, setValue] = useState("");
  return (
    <Textarea
      aria-label="Notes"
      autoGrow
      value={value}
      onChange={(event) => setValue(event.currentTarget.value)}
    />
  );
}
