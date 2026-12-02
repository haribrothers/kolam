import { z } from "zod";

/** Agent tools that `kolam init` writes setup files and the Kolam skill for. */
export const aiTool = z.enum(["claude-code", "cursor", "vscode", "windsurf", "zed", "other"]);
export type AiTool = z.infer<typeof aiTool>;

/** `false` writes no agent files; otherwise the tools to write them for. */
export const aiSettings = z.union([z.literal(false), z.object({ tools: z.array(aiTool) })]);
export type AiSettings = z.infer<typeof aiSettings>;
