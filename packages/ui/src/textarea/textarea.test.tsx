import { eachPrimitive } from "@internal/testing/primitives";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { createRef, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { implementations as fieldImplementations } from "../field";
import { PrimitivesProvider } from "../primitives";
import { Textarea } from ".";

const sample = "We sell handmade notebooks and want a calm, paper-like look."; // 60 characters

describe("US-CMP-05 Textarea", () => {
  it("is a multi-line text box, 3 rows tall by default", () => {
    render(<Textarea aria-label="About your project" />);
    const box = screen.getByRole("textbox", { name: "About your project" });
    expect(box.tagName).toBe("TEXTAREA");
    expect(box).toHaveAttribute("rows", "3");
  });

  it("forwards its ref to the textarea and keeps growing with its text", () => {
    const object = createRef<HTMLTextAreaElement>();
    const { rerender, unmount } = render(<Textarea ref={object} autoGrow aria-label="About" />);
    expect(object.current).toBe(screen.getByRole("textbox"));
    const callback = vi.fn();
    rerender(<Textarea ref={callback} autoGrow aria-label="About" />);
    expect(callback).toHaveBeenCalledWith(screen.getByRole("textbox"));
    unmount();
    expect(callback).toHaveBeenLastCalledWith(null);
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

describe.each(eachPrimitive(fieldImplementations))(
  "Textarea in a floating-label Field (%s)",
  (primitive, Field) => {
    const wrap = (ui: ReactNode) => <PrimitivesProvider value={primitive}>{ui}</PrimitivesProvider>;
    afterEach(() => vi.restoreAllMocks());

    /** The Field's float box and its label, which must sit inside it as a real label. */
    const floatOf = (container: HTMLElement) => {
      const box = container.querySelector("[data-slot=field-float]") as HTMLElement;
      const label = box.querySelector("label") as HTMLLabelElement;
      return { box, label };
    };

    it("rests the label on the first line and rises it once there is text, the text below it (D-204)", async () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      const { container } = render(
        wrap(
          <Field label="Message" labelPlacement="floating">
            <Textarea />
          </Field>,
        ),
      );
      const { box, label } = floatOf(container);
      const textarea = screen.getByRole("textbox", { name: "Message" });
      expect(container.querySelector("[data-slot=field]")).toHaveAttribute(
        "data-label-placement",
        "floating",
      );
      expect(warn).not.toHaveBeenCalled();
      expect(box).toContainElement(textarea);
      expect(label).toHaveAttribute("for", textarea.id);
      // At rest it sits where the first line starts; the first line starts below the risen label.
      expect(box.className).toContain("has-[textarea]:[--field-float-rest:1.5625rem]");
      expect(box.className).toContain("[&_textarea]:pt-6");
      expect(label.className).toContain("top-[var(--field-float-rest,calc(50%-0.625rem))]");
      expect(label.className).toContain(
        "group-has-[textarea:not(:placeholder-shown)]/float:top-1.5",
      );
      // A blank placeholder keeps an empty textarea's label down; a real one shows only on focus.
      expect(textarea).toHaveAttribute("placeholder", " ");
      expect(box.className).toContain("[&_textarea::placeholder]:text-transparent");
      expect(box).not.toHaveAttribute("data-filled");
      await userEvent.type(textarea, "Hello");
      expect(box).toHaveAttribute("data-filled");
      expect((await axe(container)).violations).toEqual([]);
    });
  },
);
