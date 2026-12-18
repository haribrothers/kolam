import { Button } from "@internal/ui/components/button";
import Link from "next/link";
import { type Block, blockUrl } from "@/lib/blocks";
import { BlockPreview } from "./block-preview";
import { BlockStatusBadge } from "./block-status";
import { CopyInstallIcon } from "./copy-install";

/** A block live in a frame: its id, title and install command, and the way to its own page. */
export function BlockFrame({ block }: { block: Block }) {
  return (
    <article
      data-slot="block-frame"
      data-block={block.name}
      aria-labelledby={`${block.name}-title`}
      className="@container overflow-hidden rounded-card border border-border bg-background"
    >
      <div className="flex items-center gap-2 border-border border-b bg-background-sunken py-1.5 ps-4 pe-2">
        <div className="me-auto flex min-w-0 items-center gap-x-2.5 @max-[35rem]:flex-col @max-[35rem]:items-start">
          <code className="max-w-full truncate font-mono text-muted-foreground text-xs">
            {block.name}
          </code>
          <div className="flex min-w-0 max-w-full items-center gap-2">
            <h2 id={`${block.name}-title`} className="truncate font-medium text-foreground text-sm">
              {block.title}
            </h2>
            <BlockStatusBadge status={block.status} />
          </div>
        </div>
        <CopyInstallIcon name={block.name} />
        <Button
          variant="outline"
          size="sm"
          aria-label={`Open ${block.name}`}
          render={<Link href={blockUrl(block)} />}
        >
          Open
        </Button>
      </div>
      <BlockPreview name={block.name} title={block.title} />
    </article>
  );
}
