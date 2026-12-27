import { describe, expect, it } from "vitest";
import { linkBlockImports } from "../src/inline-styles.ts";
import { checkAiUses } from "../src/kolam-items.ts";

describe("US-AIC-29 Find the AI blocks in their own gallery category", () => {
  it("keeps an import of another AI block relative, since blocks install side by side", () => {
    const source = [
      'import { Message } from "../../src/message";',
      'import { AiReasoning } from "../ai-reasoning/ai-reasoning";',
      'import { ModelText } from "../ai-reasoning/model-text";',
    ].join("\n");
    expect(
      linkBlockImports(source, { name: "ai-message", uses: ["message", "ai-reasoning"] }, {}),
    ).toBe(
      [
        'import { Message } from "@/components/ui/message";',
        'import { AiReasoning } from "../ai-reasoning/ai-reasoning";',
        'import { ModelText } from "../ai-reasoning/model-text";',
      ].join("\n"),
    );
  });

  it("fails naming the block when it imports a block its item doesn't use", () => {
    expect(() =>
      linkBlockImports(
        'import { AiSources } from "../ai-sources/ai-sources";',
        { name: "ai-message", uses: [] },
        {},
      ),
    ).toThrow('ai-message imports ../ai-sources; add "ai-sources" to uses in its item.json.');
  });

  it("fails naming the block and the item when an AI block uses neither a core item nor an AI block", () => {
    const others = new Map<string, unknown>([
      ["message", { kind: "component" }],
      ["hero-01", { kind: "block" }],
    ]);
    const blocks = ["ai-message", "ai-reasoning", "hero-01"];
    expect(() =>
      checkAiUses({ name: "ai-message", uses: ["message", "ai-reasoning"] }, blocks, others),
    ).not.toThrow();
    expect(() => checkAiUses({ name: "ai-message", uses: ["hero-01"] }, blocks, others)).toThrow(
      "ai-message uses hero-01, which is neither a core component nor an AI block.",
    );
    expect(() => checkAiUses({ name: "ai-chat", uses: ["ai-missing"] }, blocks, others)).toThrow(
      "ai-chat uses ai-missing, which is neither a core component nor an AI block.",
    );
  });
});
