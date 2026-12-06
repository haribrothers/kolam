"use client";

import { Tabs, TabsList, TabsPanel, TabsTab } from "@internal/ui/components/tabs";
import { proseLink } from "@/components/site/styles";
import { CodeBlock } from "./code-block";

export interface AiDocsTab {
  label: string;
  /** The file's path on this site. */
  href: string;
  /** The address as shown, such as "kolamui.com/llms.txt". */
  shown: string;
  preview: string;
}

/** One tab per file: a preview of its start and a link to the whole file. */
export function AiDocsTabs({ files }: { files: AiDocsTab[] }) {
  return (
    <Tabs variant="pill" size="sm" defaultValue={files[0]?.label} className="my-6">
      <TabsList aria-label="Files for AI tools">
        {files.map((file) => (
          <TabsTab key={file.label} value={file.label} className="font-mono">
            {file.label}
          </TabsTab>
        ))}
      </TabsList>
      {files.map((file) => (
        <TabsPanel key={file.label} value={file.label} className="mt-3">
          <CodeBlock code={file.preview} className="max-h-96" data-preview={file.label} />
          <p className="mt-2 text-sm">
            <a href={file.href} className={proseLink}>
              {file.shown}
            </a>
          </p>
        </TabsPanel>
      ))}
    </Tabs>
  );
}
