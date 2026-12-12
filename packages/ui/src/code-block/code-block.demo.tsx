import { CodeBlock, type CodeBlockProps } from ".";

const save = `import { Button } from "@/components/ui/button";

export function Save() {
  return <Button variant="outline">Save changes</Button>;
}`;

export function CodeBlockDemo(preview: Partial<CodeBlockProps>) {
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <CodeBlock
        title="save.tsx"
        language="tsx"
        code={save}
        lineNumbers
        highlight={[4]}
        {...preview}
      />
    </div>
  );
}
