import { copyPrompt } from "../../lib/copy-text.ts";
import { markdownUrl } from "../../lib/llms.ts";
import { componentUrl } from "../../lib/registry-items.ts";

/** The buttons on every block and component page, and what each copies. */
export const copyActions = [
  {
    label: "Copy prompt",
    text: "A ready-made instruction with the install command and the files it adds.",
  },
  { label: "Copy as Markdown", text: "The whole page as Markdown, for any chat tool." },
] as const;

/** The sample block header on the AI page and the prompt its "Copy prompt" button copies. */
export function copyPromptSample() {
  const name = "pricing-02";
  const title = "Pricing with billing switch";
  const files = ["components/blocks/pricing-02.tsx", "components/ui/segmented-control.tsx"];
  return { name, title, files, prompt: copyPrompt({ name, title, kind: "block", files }) };
}

/** The files any chat tool can read, by tab: the indexes and one page's Markdown. */
export interface AiDocsFile {
  label: string;
  url: string;
}

export async function aiDocsFiles(): Promise<AiDocsFile[]> {
  return [
    { label: "llms.txt", url: "/llms.txt" },
    { label: "llms-full.txt", url: "/llms-full.txt" },
    { label: "button.md", url: markdownUrl(componentUrl("button")) },
  ];
}

/** The first lines of a file, and how many more there are. */
export function previewOf(text: string, lines = 16): string {
  const all = text.trimEnd().split("\n");
  if (all.length <= lines) return all.join("\n");
  return [...all.slice(0, lines), `…${all.length - lines} more lines`].join("\n");
}
