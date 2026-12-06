import type { AiTool } from "@kolamui/schema";
import { cursorRule, mcpCommand, skillFolder, toolLabel } from "./skill";
import { defaultAiTools } from "./tools";

/** How `kolam add skill` reads for the default tool, and where the other tools get the skill. */
export const skillInstall = {
  command: "npx kolamui add skill",
  output: `Wrote ${skillFolder}/SKILL.md (${defaultAiTools.map(toolLabel).join(", ")})`,
  note: `kolam init adds it for the AI tools you picked. ${toolLabel("cursor")} gets ${cursorRule}; other tools get a Kolam section in AGENTS.md.`,
};

/**
 * The quickest way to connect each agent tool to `kolam mcp` by hand: a command to run, or steps
 * in the tool's own settings. `note` says what to know afterwards.
 */
export type McpQuickest =
  | { kind: "command"; command: string; output?: string; note: string }
  | { kind: "steps"; steps: string[]; note: string };

const server = [mcpCommand.command, ...mcpCommand.args].join(" ");

export const mcpQuickest: Readonly<Record<AiTool, McpQuickest>> = {
  "claude-code": {
    kind: "command",
    command: `claude mcp add kolam -- ${server}`,
    output: "Added the kolam MCP server",
    note: "Run it in your project folder. kolam init does this for you if you picked Claude Code in the AI tools step.",
  },
  cursor: {
    kind: "steps",
    steps: [
      "Open Cursor Settings, then MCP.",
      "Choose Add new MCP server.",
      `Name it kolam, with the command ${server}.`,
    ],
    note: "kolam init writes .cursor/mcp.json for you if you picked Cursor in the AI tools step.",
  },
  vscode: {
    kind: "command",
    command: `code --add-mcp '${JSON.stringify({ name: "kolam", command: mcpCommand.command, args: mcpCommand.args })}'`,
    note: "Run it in your project folder. kolam init writes .vscode/mcp.json for you if you picked VS Code in the AI tools step.",
  },
  windsurf: {
    kind: "steps",
    steps: [
      "Open Windsurf Settings, then Cascade, then MCP servers.",
      "Choose View raw config.",
      "Paste the snippet and save.",
    ],
    note: "Kolam can't write this file for you; paste the snippet.",
  },
  zed: {
    kind: "steps",
    steps: [
      "Open the command palette and run zed: open settings.",
      "Paste the snippet into settings.json and save.",
    ],
    note: "Kolam can't write this file for you; paste the snippet.",
  },
  other: {
    kind: "command",
    command: server,
    note: "Any tool that runs MCP servers over stdio can start this command in your project folder.",
  },
};
