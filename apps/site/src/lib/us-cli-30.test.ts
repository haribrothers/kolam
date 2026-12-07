import reference from "kolamui/reference.json" with { type: "json" };
import { describe, expect, it } from "vitest";
import {
  type ClientQuickest,
  type ClientSetup,
  clientConfig,
  quickestLines,
  withReadOnly,
} from "./mcp-clients";

const tools = reference.aiTools as unknown as {
  id: string;
  setup: ClientSetup;
  quickest: ClientQuickest;
}[];

/** A snippet with JSON punctuation removed, so args read as a command line. */
const flat = (text: string) => text.replace(/[\s",[\]\\]+/g, " ");

describe("US-CLI-30", () => {
  it("every agent tool's setup runs npx -y kolamui mcp", () => {
    expect(tools.map((tool) => tool.id).slice(1)).toEqual([
      "cursor",
      "vscode",
      "windsurf",
      "zed",
      "other",
    ]);
    for (const tool of tools) {
      const config = clientConfig(tool.setup, false);
      expect(flat(config.text), tool.id).toContain("npx");
      expect(flat(config.text), tool.id).toContain("-y kolamui mcp");
      expect(config.where.length).toBeGreaterThan(0);
    }
  });

  it("read-only mode adds --read-only after mcp, in JSON and on a command line", () => {
    for (const tool of tools) {
      const config = clientConfig(tool.setup, true);
      expect(flat(config.text), tool.id).toContain("kolamui mcp --read-only");
      if (config.json) expect(() => JSON.parse(config.text)).not.toThrow();
      if (tool.quickest.kind === "command") {
        expect(flat(quickestLines(tool.quickest, true)), tool.id).toContain("mcp --read-only");
      }
    }
    expect(withReadOnly("npx -y kolamui mcp", true)).toBe("npx -y kolamui mcp --read-only");
    expect(withReadOnly("tool mcp add kolam -- npx -y kolamui mcp", true)).toBe(
      "tool mcp add kolam -- npx -y kolamui mcp --read-only",
    );
    expect(withReadOnly("npx -y kolamui mcp", false)).toBe("npx -y kolamui mcp");
  });

  it("offers seven tools, two of which write files", () => {
    expect(reference.mcpTools).toHaveLength(7);
    expect(reference.mcpTools.filter((tool) => !tool.readOnly).map((tool) => tool.name)).toEqual([
      "kolam_add",
      "kolam_apply_theme",
    ]);
  });
});
