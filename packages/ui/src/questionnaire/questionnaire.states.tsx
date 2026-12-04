import type { ReactNode } from "react";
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
    type: "multiple",
    options: [
      { value: "charts", label: "Charts", detail: "Bar, line and area" },
      { value: "table", label: "Data table", detail: "Sort, filter, pin" },
      { value: "calendar", label: "Calendar", detail: "Week and month views" },
    ],
  },
  {
    id: "notes",
    prompt: "Anything else?",
    type: "text",
    optional: true,
    placeholder: "Tell us in a sentence",
  },
];

const done = () => {};

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
}

/** Every state on the questionnaire sheet: single choice, multiple choice, free text, plus focus and the finished panel. */
export function QuestionnaireStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-4">
      <Panel label="single choice">
        <Questionnaire
          questions={questions}
          defaultAnswers={{ building: "dashboard" }}
          onComplete={done}
        />
      </Panel>
      <Panel label="multiple choice">
        <Questionnaire
          questions={questions}
          defaultStep={1}
          defaultAnswers={{ building: "dashboard", pieces: ["charts", "table"] }}
          onComplete={done}
        />
      </Panel>
      <Panel label="free text">
        <Questionnaire
          questions={questions}
          defaultStep={2}
          defaultAnswers={{ building: "dashboard", pieces: ["charts"] }}
          onComplete={done}
        />
      </Panel>
      <Panel label="nothing picked yet">
        <Questionnaire questions={questions} onComplete={done} />
      </Panel>
    </div>
  );
}
