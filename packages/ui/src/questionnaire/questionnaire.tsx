"use client";

import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { type QuestionnaireProps, type QuestionnaireQuestion, questionnaireStyles } from "./styles";

type Answers = Record<string, unknown>;

/** True when the question has an answer worth keeping: a pick, some picks or some text. */
function answered(question: QuestionnaireQuestion, value: unknown): boolean {
  if (question.type === "multiple") return Array.isArray(value) && value.length > 0;
  if (question.type === "text") return typeof value === "string" && value.trim() !== "";
  return typeof value === "string";
}

function ArrowIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="rtl:-scale-x-100"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12l5 5L20 7" />
    </svg>
  );
}

/** The options' container: a radio group for one pick, a group of checkboxes for several. */
function Options({
  multiple,
  children,
  ...props
}: {
  multiple: boolean;
  children: ReactNode;
  className?: string;
  "aria-labelledby": string;
  "aria-describedby"?: string;
}) {
  return multiple ? (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset cannot hold the roving focus these options use
    <div role="group" {...props}>
      {children}
    </div>
  ) : (
    <div role="radiogroup" {...props}>
      {children}
    </div>
  );
}

const leftText = (count: number) => `${count} ${count === 1 ? "question" : "questions"} left`;

/** Asks a few questions one at a time: single choice, multiple choice or free text. */
export function Questionnaire({
  questions,
  onComplete,
  defaultAnswers,
  defaultStep = 0,
  children,
  className,
  "aria-label": label,
}: QuestionnaireProps) {
  const styles = questionnaireStyles();
  const ids = useId();
  const [step, setStep] = useState(() =>
    Math.min(Math.max(0, defaultStep), Math.max(0, questions.length - 1)),
  );
  const [answers, setAnswers] = useState<Answers>(() => ({ ...defaultAnswers }));
  const [active, setActive] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const moved = useRef(false);

  const question = questions[step];
  const last = step === questions.length - 1;
  const value = question ? answers[question.id] : undefined;
  const options = question?.options ?? [];
  const canGoOn = question ? question.optional === true || answered(question, value) : false;

  // After moving between questions, focus lands on the new question's answer.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    if (question?.type === "text") {
      textRef.current?.focus();
      return;
    }
    const picked = options.findIndex((option) =>
      question?.type === "multiple"
        ? Array.isArray(value) && value.includes(option.value)
        : option.value === value,
    );
    optionRefs.current[Math.max(0, picked)]?.focus();
  });

  if (!question) return null;

  const goTo = (next: number) => {
    moved.current = true;
    setActive(null);
    setStep(next);
  };

  const finish = (final: Answers) => {
    const result: Answers = {};
    for (const q of questions) result[q.id] = answered(q, final[q.id]) ? final[q.id] : null;
    setDone(true);
    onComplete(result);
  };

  const goNext = () => {
    if (!canGoOn) return;
    if (last) finish(answers);
    else goTo(step + 1);
  };

  const skip = () => {
    const next = { ...answers, [question.id]: null };
    setAnswers(next);
    if (last) finish(next);
    else goTo(step + 1);
  };

  const pick = (optionValue: string) => {
    setAnswers((current) => {
      if (question.type !== "multiple") return { ...current, [question.id]: optionValue };
      const list = Array.isArray(current[question.id]) ? (current[question.id] as string[]) : [];
      return {
        ...current,
        [question.id]: list.includes(optionValue)
          ? list.filter((v) => v !== optionValue)
          : [...list, optionValue],
      };
    });
  };

  const isPicked = (optionValue: string) =>
    question.type === "multiple"
      ? Array.isArray(value) && value.includes(optionValue)
      : value === optionValue;

  const pickedIndex = options.findIndex((option) => isPicked(option.value));
  const tabStop = active ?? Math.max(pickedIndex, 0);

  const onOptionKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const count = options.length;
    let next: number | null = null;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") next = (index + 1) % count;
    else if (event.key === "ArrowUp" || event.key === "ArrowLeft")
      next = (index - 1 + count) % count;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = count - 1;
    else if (event.key === "Enter") {
      // Space picks (the button's own click); Enter goes on to the next question.
      event.preventDefault();
      goNext();
      return;
    }
    if (next === null) return;
    event.preventDefault();
    setActive(next);
    optionRefs.current[next]?.focus();
  };

  if (done && children) {
    return (
      <div className={styles.root({ className })} data-slot="questionnaire">
        {children}
      </div>
    );
  }

  const promptId = `${ids}-prompt`;
  const descriptionId = `${ids}-description`;
  const leftId = `${ids}-left`;
  const remaining = questions.length - step - 1;
  const multiple = question.type === "multiple";

  return (
    // biome-ignore lint/a11y/useSemanticElements: a region of questions, not one fieldset of the page's form
    <div
      role="group"
      aria-label={label}
      className={styles.root({ className })}
      data-slot="questionnaire"
    >
      <div className={styles.header()}>
        <p className={styles.progress()} aria-live="polite">
          {`Question ${step + 1} of ${questions.length}`}
          {question.optional ? " · optional" : ""}
        </p>
        {!last ? (
          <button type="button" className={styles.skip()} onClick={skip}>
            Skip
          </button>
        ) : null}
      </div>
      <p id={promptId} className={styles.prompt()}>
        {question.prompt}
      </p>
      {question.description ? (
        <p id={descriptionId} className={styles.description()}>
          {question.description}
        </p>
      ) : null}
      {question.type === "text" ? (
        <textarea
          ref={textRef}
          className={styles.textarea()}
          aria-labelledby={promptId}
          aria-describedby={question.description ? descriptionId : undefined}
          placeholder={question.placeholder}
          value={typeof value === "string" ? value : ""}
          onChange={(event) =>
            setAnswers((current) => ({ ...current, [question.id]: event.target.value }))
          }
          onKeyDown={(event) => {
            // Enter goes on; Shift+Enter adds a line.
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              goNext();
            }
          }}
        />
      ) : (
        <Options
          multiple={multiple}
          aria-labelledby={promptId}
          aria-describedby={question.description ? descriptionId : undefined}
          className={styles.options()}
        >
          {options.map((option, index) => {
            const picked = isPicked(option.value);
            const labelId = `${ids}-label-${index}`;
            const detailId = `${ids}-detail-${index}`;
            const shared = {
              ref: (element: HTMLButtonElement | null) => {
                optionRefs.current[index] = element;
              },
              type: "button" as const,
              "aria-labelledby": labelId,
              "aria-describedby": option.detail ? detailId : undefined,
              tabIndex: index === tabStop ? 0 : -1,
              className: styles.option(),
              onClick: () => {
                setActive(index);
                pick(option.value);
              },
              onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => onOptionKeyDown(event, index),
            };
            const content = (
              <>
                <span
                  aria-hidden="true"
                  className={styles.indicator({
                    className: multiple ? styles.checkbox() : styles.radio(),
                  })}
                >
                  {multiple && picked ? <CheckIcon /> : null}
                </span>
                <span className={styles.optionText()}>
                  <span id={labelId} className={styles.optionLabel()}>
                    {option.label}
                  </span>
                  {option.detail ? (
                    <span id={detailId} className={styles.optionDetail()}>
                      {option.detail}
                    </span>
                  ) : null}
                </span>
              </>
            );
            // Buttons, not native inputs, so arrows only move focus and Space alone picks.
            return multiple ? (
              // biome-ignore lint/a11y/useSemanticElements: see above
              <button key={option.value} role="checkbox" aria-checked={picked} {...shared}>
                {content}
              </button>
            ) : (
              // biome-ignore lint/a11y/useSemanticElements: see above
              <button key={option.value} role="radio" aria-checked={picked} {...shared}>
                {content}
              </button>
            );
          })}
        </Options>
      )}
      <div className={styles.footer()}>
        {step > 0 ? (
          <button
            type="button"
            className={styles.button({ className: styles.back() })}
            onClick={() => goTo(step - 1)}
          >
            Back
          </button>
        ) : null}
        <button
          type="button"
          className={styles.button({ className: styles.next() })}
          disabled={!canGoOn}
          aria-describedby={last ? undefined : leftId}
          onClick={goNext}
        >
          {last ? "Finish" : "Next"}
          {last ? null : <ArrowIcon />}
        </button>
        {last ? null : (
          <span id={leftId} hidden>
            {leftText(remaining)}
          </span>
        )}
      </div>
    </div>
  );
}
