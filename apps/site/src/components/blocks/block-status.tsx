import { Badge } from "@internal/ui/components/badge";
import type { BlockStatus } from "@/lib/blocks";

const labels = { internal: "Internal", preview: "Preview" } as const;

/** A neutral badge for a block that isn't stable yet; nothing for one that is. */
export function BlockStatusBadge({ status }: { status: BlockStatus | undefined }) {
  if (status !== "internal" && status !== "preview") return null;
  return <Badge variant="outline">{labels[status]}</Badge>;
}
