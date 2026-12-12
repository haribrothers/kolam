import { Input } from "../input";
import { CopyButton, type CopyButtonProps } from ".";

export function CopyButtonDemo(preview: Partial<CopyButtonProps>) {
  return (
    <div className="flex max-w-md flex-col items-start gap-6">
      <div
        data-testid="code-block"
        className="flex w-full items-center justify-between gap-2 rounded-control border border-border bg-surface ps-3 pe-1 py-1"
      >
        <code className="font-mono text-sm">npx kolamui add card</code>
        <CopyButton value="npx kolamui add card" variant="inline" size="sm" />
      </div>
      <div className="flex items-center gap-3">
        <CopyButton value="npx kolamui add button" {...preview} />
        <CopyButton value="npx kolamui add button" label="Copy" />
      </div>
      <div className="w-full">
        <label htmlFor="api-key" className="mb-1.5 block font-medium text-sm">
          API key
        </label>
        <Input
          id="api-key"
          readOnly
          value="kolam_live_7c1a2f"
          end={<CopyButton value="kolam_live_7c1a2f" variant="inline" size="sm" />}
        />
      </div>
    </div>
  );
}
