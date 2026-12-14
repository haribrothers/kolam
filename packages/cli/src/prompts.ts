import { emitKeypressEvents } from "node:readline";
import { styleText } from "node:util";
import { isCancel, multiselect, select } from "@clack/prompts";
import { KolamError } from "@kolamui/registry";

export interface Choice<T extends string> {
  value: T;
  label: string;
  hint?: string;
  /** A dim note after the hint, such as "Hindi, Marathi". */
  note?: string;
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

/**
 * The options as the prompt library takes them. When any option carries a note, every row shows
 * its label, hint and dim note in aligned columns, since the library shows a hint only on the
 * focused row. Once `answered` turns true the rows read as their plain labels again, so the
 * answered line shows only the name, like every other prompt. Without notes the options pass
 * through as they are.
 */
export function promptOptions(
  options: Choice<string>[],
  answered: () => boolean = () => false,
): Choice<string>[] {
  if (!options.some((option) => option.note)) return options;
  const labelWidth = Math.max(...options.map((option) => option.label.length));
  const hintWidth = Math.max(...options.map((option) => option.hint?.length ?? 0));
  return options.map(({ value, label, hint, note }) => {
    const columns = note
      ? `${label.padEnd(labelWidth)}  ${(hint ?? "").padEnd(hintWidth)}  ${styleText("dim", note)}`
      : hint
        ? `${label.padEnd(labelWidth)}  ${hint}`
        : label;
    return {
      value,
      get label() {
        return answered() ? label : columns;
      },
    };
  });
}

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
  // Set by the key that ends the open question. This listener is added before the prompt's own,
  // so the flag is up by the time the prompt draws its answered line.
  const ended = { now: false };
  if (process.stdin.isTTY) emitKeypressEvents(process.stdin);
  const onKey = (_: string, key?: { name?: string; ctrl?: boolean }) => {
    last.key = key?.name === "escape" ? "escape" : "other";
    if (key?.name === "return" || key?.name === "escape" || (key?.ctrl && key.name === "c")) {
      ended.now = true;
    }
  };
  process.stdin.on("keypress", onKey);
  try {
    let index = 0;
    while (index < steps.length) {
      const step = steps[index] as Step;
      ended.now = false;
      const answer =
        step.kind === "select"
          ? await select({
              message: step.message,
              options: promptOptions(step.options, () => ended.now),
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
