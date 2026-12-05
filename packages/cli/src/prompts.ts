import { emitKeypressEvents } from "node:readline";
import { isCancel, multiselect, select } from "@clack/prompts";
import { KolamError } from "@kolamui/registry";

export interface Choice<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

/** A question in a series: a single choice or several. */
export type Step =
  | { kind: "select"; key: string; message: string; options: Choice<string>[]; initial: string }
  | {
      kind: "multiselect";
      key: string;
      message: string;
      options: Choice<string>[];
      initial: string[];
    };

/** Thrown when the person presses Ctrl-C: the command exits 1 and writes nothing. */
export class Cancelled extends KolamError {
  constructor() {
    super("E_VALIDATION", "Cancelled. Nothing was written.");
  }
}

/**
 * Asks each step in turn. Esc reopens the previous question with its answer selected; Ctrl-C
 * stops with nothing written. Returns every answer by key.
 */
export async function askAll(steps: Step[]): Promise<Record<string, string | string[]>> {
  const answers: Record<string, string | string[]> = {};
  const last: { key: "escape" | "other" } = { key: "other" };
  if (process.stdin.isTTY) emitKeypressEvents(process.stdin);
  const onKey = (_: string, key?: { name?: string; ctrl?: boolean }) => {
    last.key = key?.name === "escape" ? "escape" : "other";
  };
  process.stdin.on("keypress", onKey);
  try {
    let index = 0;
    while (index < steps.length) {
      const step = steps[index] as Step;
      const answer =
        step.kind === "select"
          ? await select({
              message: step.message,
              options: step.options,
              initialValue: (answers[step.key] as string | undefined) ?? step.initial,
            })
          : await multiselect({
              message: step.message,
              options: step.options,
              initialValues: (answers[step.key] as string[] | undefined) ?? step.initial,
              required: false,
            });
      if (isCancel(answer)) {
        if (last.key === "escape" && index > 0) {
          index--;
          continue;
        }
        throw new Cancelled();
      }
      answers[step.key] = answer as string | string[];
      index++;
    }
  } finally {
    process.stdin.off("keypress", onKey);
  }
  return answers;
}
