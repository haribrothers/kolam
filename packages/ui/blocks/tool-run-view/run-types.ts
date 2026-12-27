// A run as its details view takes it. The steps are the same reasoning and tool-call parts a chat
// message holds, so an app can pass the parts of the message that belongs to the run. What only
// this view shows (a step's name, the changes behind an approval) is optional.
import type { ChangedFile } from "../ai-file-tree/ai-file-tree";
import type { ToolCallStatus } from "../ai-tool/ai-tool";

export type RunStatus = "running" | "awaiting-approval" | "succeeded" | "failed";

/** A file a tool changes, or asks to change, with its lines as a diff. */
export interface FileChange extends ChangedFile {
  /** The lines as a diff: "+" added, "-" removed, a space for lines that stay. */
  diff?: string;
}

export interface RunReasoning {
  type: "reasoning";
  id?: string;
  /** What the step says, such as "Planned the change". */
  label?: string;
  /** Model output, read as a little Markdown. */
  text: string;
  /** Left out while it is still thinking. */
  durationMs?: number;
}

export interface RunToolCall {
  type: "tool-call";
  id: string;
  /** The tool's name, such as "files.write". */
  tool: string;
  /** What the step says, such as "Edit 3 files". Without it, the tool's name. */
  label?: string;
  /** A few words after the tool's name, such as "3 results". */
  detail?: string;
  status: ToolCallStatus;
  /** What the tool was given: JSON, or text. */
  input?: unknown;
  /** What it returned: JSON, or text. */
  output?: unknown;
  durationMs?: number;
  /** The approval's question. Without it the view asks from the files or the tool's name. */
  question?: string;
  /** What the approval says after the tool's name, such as "nothing is sent until you allow it". */
  hint?: string;
  /** The files it changes, or asks to change. */
  files?: FileChange[];
}

export type RunStep = RunReasoning | RunToolCall;

export interface Run {
  id: string;
  title: string;
  status: RunStatus;
  /** What the assistant did, in order. Add steps, and change them, as the stream arrives. */
  steps: RunStep[];
  durationMs: number;
  tokens: number;
}
