import { Button } from "@internal/ui/components/button";
import { CopyButton } from "@internal/ui/components/copy-button";
import { GitHubIcon } from "@/components/site/icons";
import { editUrl } from "@/lib/edit-url";

/** "Copy page as Markdown" and "Edit on GitHub", under a docs page's lead. */
export function PageActions({ markdown, contentPath }: { markdown: string; contentPath: string }) {
  return (
    <>
      <CopyButton
        value={markdown}
        label="Copy page as Markdown"
        className="[&_button]:h-control-sm"
      />
      <Button
        variant="outline"
        size="sm"
        render={<a href={editUrl(contentPath)} target="_blank" rel="noopener" />}
        startIcon={<GitHubIcon />}
      >
        Edit on GitHub
        <span className="sr-only"> (opens in a new tab)</span>
      </Button>
    </>
  );
}
