import { CopyButton } from "@internal/ui/components/copy-button";
import { siteUrl } from "@/lib/build";
import { llmsFull } from "@/lib/llms";
import { componentMarkdown, docsPageMarkdown, llmsIndexText } from "@/lib/llms-content";
import { docsPagesInOrder, registryItems } from "@/lib/site-content";
import { aiDocsFiles, copyActions, copyPromptSample, previewOf } from "./ai-docs-content";
import { AiDocsTabs } from "./ai-docs-tabs";

/**
 * "Docs for any AI tool": tabs that preview llms.txt, llms-full.txt and one component's Markdown,
 * each linking to its file. The previews are the start of the real files of this build.
 */
export async function AiDocsFiles() {
  const files = await aiDocsFiles();
  // llms-full.txt starts with the first page in the sidebar.
  const firstPage = docsPagesInOrder()[0];
  const [index, first, button] = await Promise.all([
    llmsIndexText(),
    firstPage ? docsPageMarkdown(firstPage) : "",
    registryItems().then((items) => {
      const item = items.find((candidate) => candidate.name === "button");
      return item ? componentMarkdown(item) : "";
    }),
  ]);
  const previews = [index, llmsFull(first ? [first] : []), button];
  return (
    <AiDocsTabs
      files={files.map((file, i) => ({
        ...file,
        href: file.url,
        shown: `${siteUrl.replace(/^https:\/\//, "")}${file.url}`,
        preview: previewOf(previews[i] ?? ""),
      }))}
    />
  );
}

/** The sample block header with its "Copy prompt" button, and what each copy button is for. */
export function CopyPromptSample() {
  const sample = copyPromptSample();
  return (
    <div className="not-prose my-6 flex flex-col gap-4">
      <p className="text-muted-foreground text-sm">On every block and component page</p>
      <div className="overflow-hidden rounded-card border border-border">
        <div className="flex items-center gap-3 border-border border-b bg-background-sunken px-4 py-2">
          <code className="font-mono text-muted-foreground text-xs">{sample.name}</code>
          <span className="min-w-0 flex-1 truncate text-foreground text-sm">{sample.title}</span>
          <CopyButton value={sample.prompt} label="Copy prompt" />
        </div>
        <div aria-hidden="true" className="grid grid-cols-3 gap-3 p-4">
          {[0, 1, 2].map((card) => (
            <div
              key={card}
              className={`flex flex-col gap-2 rounded-control border p-3 ${card === 1 ? "border-accent" : "border-border"}`}
            >
              <span className="h-1.5 w-1/3 rounded-full bg-muted" />
              <span className="h-3 w-1/2 rounded-xs bg-foreground" />
              <span className="h-1.5 w-3/4 rounded-full bg-muted" />
              <span
                className={`mt-2 h-5 rounded-xs ${card === 1 ? "bg-accent" : "border border-border"}`}
              />
            </div>
          ))}
        </div>
      </div>
      <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[auto_1fr]">
        {copyActions.map((action) => (
          <div key={action.label} className="contents">
            <dt className="font-medium text-foreground">{action.label}</dt>
            <dd className="text-muted-foreground">{action.text}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
