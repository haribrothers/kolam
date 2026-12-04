import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Questionnaire, type QuestionnaireQuestion } from ".";

const questions: QuestionnaireQuestion[] = [
  {
    id: "building",
    prompt: "What are you building?",
    type: "single",
    options: [
      { value: "dashboard", label: "A dashboard", detail: "Tables, charts, settings" },
      { value: "marketing", label: "A marketing site", detail: "Landing pages and pricing" },
    ],
  },
  {
    id: "pieces",
    prompt: "Which pieces do you need?",
    description: "Pick as many as you like.",
    type: "multiple",
    options: [
      { value: "charts", label: "Charts" },
      { value: "table", label: "Data table" },
      { value: "calendar", label: "Calendar" },
    ],
  },
  { id: "notes", prompt: "Anything else?", type: "text", optional: true },
];

describe("Questionnaire", () => {
  const option = (name: string) => screen.getByRole("radio", { name });

  it("shows one question at a time with its place and options", () => {
    render(<Questionnaire questions={questions} onComplete={() => {}} />);
    expect(screen.getByText("Question 1 of 3")).toBeInTheDocument();
    expect(screen.getByRole("radiogroup", { name: "What are you building?" })).toBeInTheDocument();
    expect(option("A dashboard")).toHaveAccessibleDescription("Tables, charts, settings");
    expect(screen.queryByText("Which pieces do you need?")).toBeNull();
  });

  it("says how many questions are left on the Next button", () => {
    render(<Questionnaire questions={questions} onComplete={() => {}} />);
    expect(screen.getByRole("button", { name: "Next" })).toHaveAccessibleDescription(
      "2 questions left",
    );
  });

  it("moves focus between options with the arrow keys, without picking", async () => {
    render(<Questionnaire questions={questions} onComplete={() => {}} />);
    await userEvent.tab(); // Skip
    await userEvent.tab();
    expect(option("A dashboard")).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    expect(option("A marketing site")).toHaveFocus();
    expect(option("A marketing site")).toHaveAttribute("aria-checked", "false");
    await userEvent.keyboard("{ArrowDown}");
    expect(option("A dashboard")).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    expect(option("A marketing site")).toHaveFocus();
  });

  it("picks with Space and goes to the next question with Enter", async () => {
    render(<Questionnaire questions={questions} onComplete={() => {}} />);
    await userEvent.tab(); // Skip
    await userEvent.tab();
    await userEvent.keyboard("{ArrowDown}");
    await userEvent.keyboard(" ");
    expect(option("A marketing site")).toHaveAttribute("aria-checked", "true");
    await userEvent.keyboard("{Enter}");
    expect(screen.getByText("Question 2 of 3")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Charts" })).toHaveFocus();
  });

  it("does not go on from a required question without an answer", async () => {
    render(<Questionnaire questions={questions} onComplete={() => {}} />);
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    await userEvent.tab(); // Skip
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByText("Question 1 of 3")).toBeInTheDocument();
  });

  it("keeps the earlier answer when going back", async () => {
    render(<Questionnaire questions={questions} onComplete={() => {}} />);
    await userEvent.click(option("A marketing site"));
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Data table" }));
    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByText("Question 1 of 3")).toBeInTheDocument();
    expect(option("A marketing site")).toHaveAttribute("aria-checked", "true");
    expect(option("A marketing site")).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("checkbox", { name: "Data table" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("toggles several picks on a multiple-choice question", async () => {
    render(<Questionnaire questions={questions} defaultStep={1} onComplete={() => {}} />);
    expect(
      screen.getByRole("group", { name: "Which pieces do you need?" }),
    ).toHaveAccessibleDescription("Pick as many as you like.");
    const charts = screen.getByRole("checkbox", { name: "Charts" });
    await userEvent.click(charts);
    await userEvent.keyboard("{ArrowDown} ");
    expect(charts).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("checkbox", { name: "Data table" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    await userEvent.click(charts);
    expect(charts).toHaveAttribute("aria-checked", "false");
  });

  it("finishes with every answer, skipped ones as null", async () => {
    const onComplete = vi.fn();
    render(<Questionnaire questions={questions} onComplete={onComplete} />);
    await userEvent.click(option("A dashboard"));
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    await userEvent.click(screen.getByRole("button", { name: "Skip" }));
    expect(screen.getByText("Question 3 of 3 · optional")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Anything else?" })).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Finish" }));
    expect(onComplete).toHaveBeenCalledWith({ building: "dashboard", pieces: null, notes: null });
  });

  it("keeps free text and finishes with Enter", async () => {
    const onComplete = vi.fn();
    render(
      <Questionnaire
        questions={questions}
        defaultStep={2}
        defaultAnswers={{ building: "marketing", pieces: ["charts"] }}
        onComplete={onComplete}
      >
        All set
      </Questionnaire>,
    );
    await userEvent.type(
      screen.getByRole("textbox", { name: "Anything else?" }),
      "Dark mode{Enter}",
    );
    expect(onComplete).toHaveBeenCalledWith({
      building: "marketing",
      pieces: ["charts"],
      notes: "Dark mode",
    });
    expect(screen.getByText("All set")).toBeInTheDocument();
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <>
        <Questionnaire aria-label="Onboarding" questions={questions} onComplete={() => {}} />
        <Questionnaire
          aria-label="Onboarding, step 2"
          questions={questions}
          defaultStep={1}
          defaultAnswers={{ pieces: ["charts"] }}
          onComplete={() => {}}
        />
        <Questionnaire
          aria-label="Onboarding, step 3"
          questions={questions}
          defaultStep={2}
          onComplete={() => {}}
        />
      </>,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
