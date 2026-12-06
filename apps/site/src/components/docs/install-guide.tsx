import { Alert } from "@internal/ui/components/alert";
import type { ReactNode } from "react";
import { readInitOutputs } from "@/lib/generated-data";
import {
  componentsFolder,
  type FrameworkId,
  frameworkIds,
  type GuideTab,
  type InitOutput,
  type InitOutputs,
  manualKolamJson,
  uiAlias,
  visibleGuideTabs,
} from "@/lib/init-output";
import { CodeBlock } from "./code-block";
import { FrameworkTabs, PerFramework } from "./framework-tabs";

/** The frameworks init detects, with what it recorded for each. */
export function detectedOutputs(outputs: InitOutputs): [FrameworkId, InitOutput][] {
  return frameworkIds.flatMap((id) => {
    const output = outputs.frameworks[id];
    return output?.detected ? [[id, output] as [FrameworkId, InitOutput]] : [];
  });
}

/** The terminal text of an init run: the command with its prompt, then what init printed. */
export function terminalText(outputs: InitOutputs, output: InitOutput): string {
  return [`$ ${outputs.command}`, ...(output.lines ?? [])].join("\n");
}

/** The "Use it" example, importing from where init puts components. */
export function useItCode(output: InitOutput | undefined): string {
  return [
    `import { Button } from "${uiAlias(output)}/button";`,
    "",
    "export default function Page() {",
    "  return <Button>Save changes</Button>;",
    "}",
  ].join("\n");
}

/** The guide's framework tabs: one per framework `kolam init` detects, then Manual. */
export async function FrameworkGuide({ children }: { children: ReactNode }) {
  const outputs = await readInitOutputs();
  return <FrameworkTabs tabs={visibleGuideTabs(outputs)}>{children}</FrameworkTabs>;
}

/** The real `kolam init --yes` output for the chosen framework, recorded from the CLI. */
export async function InitTerminal() {
  const outputs = await readInitOutputs();
  const content: Partial<Record<GuideTab, ReactNode>> = {};
  for (const [id, output] of detectedOutputs(outputs)) {
    const text = terminalText(outputs, output);
    content[id] = (
      <CodeBlock code={text} variant="terminal" collapseAfter={false} data-terminal={id} />
    );
  }
  return <PerFramework content={content} />;
}

/** Where components land in the chosen framework's project, such as `components/ui/`. */
export async function ComponentsFolder() {
  const outputs = await readInitOutputs();
  const content: Partial<Record<GuideTab, ReactNode>> = {
    manual: <code>{componentsFolder(outputs.frameworks.vite)}</code>,
  };
  for (const [id, output] of detectedOutputs(outputs)) {
    content[id] = <code>{componentsFolder(output)}</code>;
  }
  return <PerFramework content={content} />;
}

/** "Use it": a page that imports the button from where the chosen framework keeps components. */
export async function UseIt() {
  const outputs = await readInitOutputs();
  const content: Partial<Record<GuideTab, ReactNode>> = {
    manual: <CodeBlock code={useItCode(outputs.frameworks.vite)} language="tsx" />,
  };
  for (const [id, output] of detectedOutputs(outputs)) {
    content[id] = <CodeBlock code={useItCode(output)} language="tsx" />;
  }
  return <PerFramework content={content} />;
}

/** The manual setup: what `kolam init` does, by hand, from what it wrote in a Vite project. */
export async function ManualSetup() {
  const output = (await readInitOutputs()).frameworks.vite;
  const install = output.install ?? `npm install ${(output.packages ?? []).join(" ")}`;
  return (
    <>
      <p>Kolam needs React 19, TypeScript and Tailwind CSS 4. Do what init does, by hand:</p>
      <ol>
        <li>
          <p>Install the packages components and the theme use:</p>
          <CodeBlock code={install} language="bash" />
        </li>
        <li>
          <p>
            Paste the theme tokens right after <code>@import "tailwindcss";</code> in the CSS file
            that imports Tailwind:
          </p>
          <CodeBlock code={(output.themeBlock ?? "").trimEnd()} language="css" />
        </li>
        <li>
          <p>
            Add the <code>cn()</code> helper as{" "}
            <code>{output.utilsPath ?? "src/lib/utils.ts"}</code>:
          </p>
          <CodeBlock code={(output.utils ?? "").trimEnd()} language="typescript" />
        </li>
        <li>
          <p>
            Create <code>kolam.json</code> in the project root, with your CSS file and import
            aliases:
          </p>
          <CodeBlock code={manualKolamJson(output).trimEnd()} language="json" />
        </li>
      </ol>
    </>
  );
}

/** A highlighted note, such as the Radix callout. `tone` picks its colour; accent by default. */
export function Callout({
  tone = "accent",
  title,
  children,
}: {
  tone?: "accent" | "info" | "warning";
  title?: string;
  children?: ReactNode;
}) {
  return (
    <Alert variant={tone} title={title} className="not-prose my-6">
      {children}
    </Alert>
  );
}
