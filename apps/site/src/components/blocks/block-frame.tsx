import { Badge } from "@internal/ui/components/badge";
import { Button } from "@internal/ui/components/button";
import Link from "next/link";
import { type Block, blockUrl } from "@/lib/blocks";
import { BlockPreview } from "./block-preview";
import { BlockStatusBadge } from "./block-status";
import { CopyInstallIcon } from "./copy-install";

/**
 * A block live in a frame: its id, title and install command, and the way to its own page. An AI
 * block also says what it is and what it is built from, since those blocks are picked as pieces.
 */
export function BlockFrame({ block, uses }: { block: Block; uses?: readonly string[] }) {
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
      {block.topic === "ai" ? <BuiltFrom block={block} uses={uses ?? []} /> : null}
      <BlockPreview name={block.name} title={block.title} />
    </article>
  );
}

/** An AI block's summary and the items it is built from, between its header and its preview. */
function BuiltFrom({ block, uses }: { block: Block; uses: readonly string[] }) {
  return (
    <div
      data-slot="block-built-from"
      className="flex flex-col gap-2 border-border border-b px-4 py-3 text-sm"
    >
      <p className="text-muted-foreground leading-relaxed">{block.summary}</p>
      {uses.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <h3 id={`${block.name}-built-from`} className="me-1 font-medium text-foreground text-xs">
            Built from
          </h3>
          <ul aria-labelledby={`${block.name}-built-from`} className="flex flex-wrap gap-1.5">
            {uses.map((name) => (
              <li key={name} className="flex">
                <Badge variant="outline" className="h-6 bg-surface px-2 font-mono font-normal">
                  {name}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
