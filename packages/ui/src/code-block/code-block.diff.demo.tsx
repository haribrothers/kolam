import { CodeBlock } from ".";

const change = `@@ -4,3 +4,3 @@
-  theme: "kolam",
+  theme: "turmeric",
   radius: "md",`;

export function CodeBlockDiffDemo() {
  return (
    <div className="max-w-xl">
      <CodeBlock variant="diff" title="kolam.json" code={change} />
    </div>
  );
}
