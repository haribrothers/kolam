// The live eval runner: a model works through a task in the fixture app with the Kolam skill it
// was given, using the kolam CLI, the Kolam MCP tools and plain file access. It calls the Claude
// Messages API over HTTP with the key from the environment. Only the nightly and release jobs run
// it (KOLAM_SKILL_EVAL_LIVE=1); pull requests from forks never do.
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const apiUrl = "https://api.anthropic.com/v1/messages";
const maxOutput = 20_000;

const tools = [
  {
    name: "run_kolam",
    description:
      "Runs the kolam CLI in the project folder (the same as npx kolamui <args>). Returns the exit code and output.",
    input_schema: {
      type: "object",
      properties: { args: { type: "array", items: { type: "string" } } },
      required: ["args"],
      additionalProperties: false,
    },
  },
  {
    name: "call_mcp_tool",
    description: "Calls one of the Kolam MCP tools (kolam_search, kolam_get_item, kolam_add, …).",
    input_schema: {
      type: "object",
      properties: { name: { type: "string" }, arguments: { type: "object" } },
      required: ["name"],
      additionalProperties: false,
    },
  },
  {
    name: "list_files",
    description: "Lists the files in a folder of the project (node_modules left out).",
    input_schema: {
      type: "object",
      properties: { path: { type: "string" } },
      additionalProperties: false,
    },
  },
  {
    name: "read_file",
    description: "Reads a file of the project.",
    input_schema: {
      type: "object",
      properties: { path: { type: "string" } },
      required: ["path"],
      additionalProperties: false,
    },
  },
  {
    name: "write_file",
    description: "Writes a whole file of the project.",
    input_schema: {
      type: "object",
      properties: { path: { type: "string" }, content: { type: "string" } },
      required: ["path", "content"],
      additionalProperties: false,
    },
  },
];

const clip = (text) =>
  text.length > maxOutput
    ? `${text.slice(0, maxOutput)}\n… (${text.length - maxOutput} more characters)`
    : text;

async function listFiles(ws, folder) {
  const out = [];
  const walk = async (relative) => {
    for (const entry of await readdir(ws.inside(relative), { withFileTypes: true })) {
      if (entry.name === "node_modules" || entry.name === ".git") continue;
      const child = path.posix.join(relative, entry.name);
      if (entry.isDirectory()) await walk(child);
      else out.push(child);
    }
  };
  await walk(folder || ".");
  return out.join("\n");
}

async function useTool(ws, block) {
  const input = block.input ?? {};
  switch (block.name) {
    case "run_kolam": {
      if (!Array.isArray(input.args) || input.args.includes("init")) {
        throw new Error("Pass args as a list; the project is already set up.");
      }
      const result = await ws.kolam(input.args.map(String));
      return `exit ${result.exitCode}\n${result.stdout}${result.stderr}`;
    }
    case "call_mcp_tool": {
      const result = await ws.callTool(String(input.name), input.arguments ?? {});
      return result.text;
    }
    case "list_files":
      return listFiles(ws, input.path);
    case "read_file":
      return readFile(ws.inside(String(input.path)), "utf8");
    case "write_file": {
      const target = ws.inside(String(input.path));
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, String(input.content));
      return `Wrote ${input.path}`;
    }
    default:
      throw new Error(`There's no tool called ${block.name}.`);
  }
}

/** The skill as installed in the workspace, as the agent reads it. */
async function installedSkill(ws) {
  const folder = ws.inside(".claude/skills/kolam");
  const parts = [await readFile(path.join(folder, "SKILL.md"), "utf8")];
  for (const name of (await readdir(path.join(folder, "references"))).sort()) {
    parts.push(
      `# references/${name}\n\n${await readFile(path.join(folder, "references", name), "utf8")}`,
    );
  }
  return parts.join("\n\n---\n\n");
}

/** Works through one task with the model; resolves with a transcript summary. */
export async function runAgent(task, ws, config, apiKey) {
  const system = [
    "You are a coding agent working in a React project. Complete the task with the tools, then reply with a one-paragraph summary. Don't ask questions; the person isn't available, so make reasonable choices.",
    "The project has this agent skill installed. Follow it.",
    await installedSkill(ws),
  ].join("\n\n");
  const messages = [{ role: "user", content: task.task }];
  for (let turn = 0; turn < (config.maxTurns ?? 30); turn++) {
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        // A request a safety check declines is retried on another model instead of failing.
        "anthropic-beta": "server-side-fallback-2026-07-01",
      },
      body: JSON.stringify({
        model: config.model,
        max_tokens: 16000,
        thinking: { type: "adaptive" },
        output_config: { effort: config.effort ?? "high" },
        fallbacks: "default",
        system,
        tools,
        messages,
      }),
      signal: AbortSignal.timeout(10 * 60_000),
    });
    if (!response.ok) {
      throw new Error(`The model API answered ${response.status}: ${clip(await response.text())}`);
    }
    const message = await response.json();
    messages.push({ role: "assistant", content: message.content });
    if (message.stop_reason === "refusal") throw new Error("The model declined the task.");
    const uses = message.content.filter((block) => block.type === "tool_use");
    if (message.stop_reason !== "tool_use" || uses.length === 0) {
      return message.content
        .filter((block) => block.type === "text")
        .map((block) => block.text)
        .join("\n");
    }
    const results = [];
    for (const block of uses) {
      try {
        results.push({
          type: "tool_result",
          tool_use_id: block.id,
          content: clip(await useTool(ws, block)),
        });
      } catch (error) {
        results.push({
          type: "tool_result",
          tool_use_id: block.id,
          content: error instanceof Error ? error.message : String(error),
          is_error: true,
        });
      }
    }
    messages.push({ role: "user", content: results });
  }
  throw new Error(`The agent didn't finish within ${config.maxTurns ?? 30} turns.`);
}
