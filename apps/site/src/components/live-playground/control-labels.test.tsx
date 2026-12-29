// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Control } from "./controls-panel";

afterEach(() => cleanup());

const choice = (...labels: string[]) =>
  render(
    <Control
      control={{
        prop: "size",
        label: "Size",
        group: "Shape",
        control: "select",
        default: labels[0] as string,
        options: labels.map((label) => ({ value: label, label })),
      }}
      value={labels[0] as string}
      onChange={() => {}}
    />,
  );

describe("a choice in the playground's controls", () => {
  it("shows its options side by side when their labels fit", () => {
    choice("Small", "Medium", "Large");
    expect(screen.getAllByRole("radio")).toHaveLength(3);
  });

  it("is a select when the labels are too long together, though each one is short", () => {
    choice("Medium, 84 px", "Small, 52 px", "Large, 124 px");
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
    expect(screen.getByRole("combobox")).toBeTruthy();
  });
});
