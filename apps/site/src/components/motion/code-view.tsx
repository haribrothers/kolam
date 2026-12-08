import { CodeBlock } from "@internal/ui/components/code-block";

/**
 * One block of the playground's code panel, coloured like every code block on the site. The panel
 * has a single "Copy code" for both blocks, so the block's own Copy button is left out.
 */
export function CodeView({
  title,
  code,
  language,
}: {
  title: string;
  code: string;
  language: "tsx" | "css";
}) {
  return (
    <div data-slot="playground-code" data-language={language}>
      <p className="overline mb-2 text-code-comment">{title}</p>
      <div className="[&_[data-slot=code-block-copy]]:hidden">
        <CodeBlock code={code} language={language} size="sm" collapseAfter={false} wrap />
      </div>
    </div>
  );
}
