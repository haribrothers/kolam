// The chat data contract: the parts a message is made of, as an app's stream delivers them. Append
// parts as they arrive; nothing here calls a model.
import type { ToolCallStatus } from "../ai-tool/ai-tool";

export type { ToolCallStatus } from "../ai-tool/ai-tool";

export interface TextPart {
  type: "text";
  /** Model output, read as a little Markdown. `[1]` cites the message's first source. */
  text: string;
}

export interface ReasoningPart {
  type: "reasoning";
  text: string;
  durationMs?: number;
}

export interface ToolCallPart {
  type: "tool-call";
  id: string;
  /** The tool's name, such as "search_docs". */
  tool: string;
  /** What the step says, such as "Searched the docs". */
  label: string;
  /** A few words after the label, such as "seat pricing". */
  detail?: string;
  status: ToolCallStatus;
  input?: unknown;
  output?: unknown;
  durationMs?: number;
}

export interface SourcePart {
  type: "source";
  id: string;
  title: string;
  url: string;
  excerpt?: string;
}

export interface ArtifactPart {
  type: "artifact";
  title: string;
  subtitle?: string;
  onOpen?: () => void;
}

export interface CheckpointPart {
  type: "checkpoint";
  id: string;
  label: string;
  description: string;
}

export type Part =
  | TextPart
  | ReasoningPart
  | ToolCallPart
  | SourcePart
  | ArtifactPart
  | CheckpointPart;

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  /** On an assistant message, the run it belongs to. */
  runId?: string;
  parts: Part[];
}

export type ChatStatus = "ready" | "streaming" | "awaiting-approval" | "error";
