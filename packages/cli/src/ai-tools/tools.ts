import type { AiTool } from "@kolamui/schema";

/** The agent tools `kolam init` offers, in prompt order, with their prompt labels. */
export const aiTools: readonly { id: AiTool; label: string }[] = [
  { id: "claude-code", label: "Claude Code" },
  { id: "cursor", label: "Cursor" },
  { id: "vscode", label: "VS Code" },
  { id: "windsurf", label: "Windsurf" },
  { id: "zed", label: "Zed" },
  { id: "other", label: "Other" },
];

/** The tools picked when nobody chooses: the default answer and `--yes`. */
export const defaultAiTools: AiTool[] = ["claude-code"];
