import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { emitKeypressEvents } from "node:readline";
import { isCancel, select } from "@clack/prompts";
import { mergedText } from "@kolamui/registry";
import { type FilePlan, unresolved } from "../install";
import { createState, type MergeState, press } from "./model";
import { colourPaint, plainPaint, renderMergeView } from "./render";

/** Opens the current file's merge result in $EDITOR and takes what the person saves. */
async function editInEditor(plan: FilePlan): Promise<void> {
  const editor = process.env.VISUAL ?? process.env.EDITOR ?? "vi";
  const dir = await mkdtemp(path.join(tmpdir(), "kolam-merge-"));
  const file = path.join(dir, path.basename(plan.path));
  try {
    await writeFile(
      file,
      plan.manual ??
        mergedText(plan.hunks ?? [], plan.choices, `registry ${plan.entry.item.version}`),
    );
    spawnSync(editor, [file], { stdio: "inherit", shell: process.platform === "win32" });
    const edited = await readFile(file, "utf8");
    if (!/^(<<<<<<<|=======|>>>>>>>)/m.test(edited)) plan.manual = edited;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

/**
 * The full-screen merge view. Resolves when the person applies (every conflict has a choice) or
 * quits; quitting writes nothing.
 */
export function runMergeView(plans: FilePlan[]): Promise<"apply" | "quit"> {
  const { stdin, stdout } = process;
  const paint = stdout.isTTY && process.env.NO_COLOR === undefined ? colourPaint : plainPaint;
  let state: MergeState = createState(plans);
  const draw = () => {
    stdout.write(`\u001b[H\u001b[2J${renderMergeView(state, stdout.columns ?? 100, paint)}`);
  };
  return new Promise((resolve) => {
    emitKeypressEvents(stdin);
    stdin.setRawMode?.(true);
    stdin.resume();
    stdout.write("\u001b[?1049h\u001b[?25l");
    const finish = (result: "apply" | "quit") => {
      stdin.off("keypress", onKey);
      stdout.off("resize", draw);
      stdin.setRawMode?.(false);
      stdin.pause();
      stdout.write("\u001b[?25h\u001b[?1049l");
      resolve(result);
    };
    const onKey = async (_: string, key: { name?: string; ctrl?: boolean } = {}) => {
      if (key.name === "e") {
        const current = state.hunks[state.selected];
        if (!current) return;
        stdout.write("\u001b[?25h\u001b[?1049l");
        stdin.setRawMode?.(false);
        await editInEditor(current.plan);
        stdin.setRawMode?.(true);
        stdout.write("\u001b[?1049h\u001b[?25l");
        state = { ...state };
        draw();
        return;
      }
      const name = key.ctrl && key.name === "c" ? "ctrl-c" : (key.name ?? "");
      state = press(state, name);
      if (state.done) finish(state.done);
      else draw();
    };
    stdin.on("keypress", onKey);
    stdout.on("resize", draw);
    draw();
  });
}

/** `--no-tui`: each conflict printed in turn with a plain Mine / Theirs / Both question. */
export async function askConflicts(
  plans: FilePlan[],
  write: (line: string) => void,
): Promise<"apply" | "quit"> {
  for (const plan of plans) {
    for (const [index, hunk] of (plan.hunks ?? []).entries()) {
      if (hunk.kind !== "conflict" || plan.choices.has(index)) continue;
      write(
        `${plan.path} @@ -${hunk.yoursStart},${hunk.yours.length} +${hunk.theirsStart},${hunk.theirs.length} ${hunk.label}`,
      );
      write("Yours:");
      for (const line of hunk.yours) write(`- ${line}`);
      write(`Registry ${plan.entry.item.version}:`);
      for (const line of hunk.theirs) write(`+ ${line}`);
      const answer = await select({
        message: "Keep which lines?",
        options: [
          { value: "mine", label: "Mine" },
          { value: "theirs", label: "Theirs" },
          { value: "both", label: "Both", hint: "mine, then the registry's" },
        ],
      });
      if (isCancel(answer)) return "quit";
      plan.choices.set(index, answer as "mine" | "theirs" | "both");
    }
  }
  return unresolved(plans) === 0 ? "apply" : "quit";
}
