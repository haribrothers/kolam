import { CodeBlock } from ".";

const output = `$ npx kolamui add dialog
✔ Added dialog, drawer and button
! button.tsx has local changes. Merged them.
✖ Couldn't reach the registry. Try again.`;

export function CodeBlockTerminalDemo() {
  return (
    <div className="max-w-xl">
      <CodeBlock variant="terminal" code={output} />
    </div>
  );
}
