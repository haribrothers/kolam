import { CodeBlock } from ".";

export function CodeBlockTabsDemo() {
  return (
    <div className="max-w-xl">
      <CodeBlock
        variant="terminal"
        title="Package managers"
        tabs={[
          { label: "pnpm", code: "$ pnpm dlx kolamui add code-block" },
          { label: "npm", code: "$ npx kolamui add code-block" },
          { label: "yarn", code: "$ yarn dlx kolamui add code-block" },
          { label: "bun", code: "$ bunx kolamui add code-block" },
        ]}
      />
    </div>
  );
}
