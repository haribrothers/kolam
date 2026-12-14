"use client";

import { useState } from "react";
import { Questionnaire, type QuestionnaireProps, type QuestionnaireQuestion } from ".";

const onboardingQuestions: QuestionnaireQuestion[] = [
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

export function QuestionnaireDemo(preview: Partial<QuestionnaireProps>) {
  const [answers, setAnswers] = useState<Record<string, unknown> | null>(null);
  return (
    <div className="flex flex-col gap-4">
      <Questionnaire
        aria-label="Getting started"
        questions={onboardingQuestions}
        onComplete={setAnswers}
        {...preview}
      >
        <p className="font-semibold text-lg">Thanks, you are all set.</p>
        <pre className="overflow-auto rounded-control bg-muted p-3 font-mono text-xs">
          {JSON.stringify(answers, null, 2)}
        </pre>
      </Questionnaire>
    </div>
  );
}
