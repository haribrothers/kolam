"use client";

import { useState } from "react";
import { CodeBlock } from "../code-block";
import { TerminalLine } from "./terminal";

/**
 * `kolam build` output beside the JSON it wrote: each item line is a button that shows that item's
 * built file in the panel.
 */
export function BuildOutputExplorer({
  items,
  indexLine,
}: {
  items: { name: string; line: string; json: string }[];
  indexLine: string;
}) {
  const [selected, setSelected] = useState(items[0]?.name ?? "");
  const item = items.find((candidate) => candidate.name === selected) ?? items[0];

  return (
    <div className="not-prose my-4 grid gap-4 @2xl:grid-cols-2">
      <div className="h-fit min-w-0 overflow-hidden rounded-lg bg-code-surface text-code-text">
        <section
          // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region must be reachable by keyboard.
          tabIndex={0}
          aria-label="kolam build output"
          className="overflow-x-auto p-4 font-mono text-[0.8125rem] leading-[1.6] outline-none focus-visible:shadow-focus-ring"
        >
          <div className="w-max min-w-full">
            <TerminalLine line="$ npx kolamui build" />
            <ul aria-label="Built items">
              {items.map((entry) => {
                const on = entry.name === item?.name;
                return (
                  <li key={entry.name}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => setSelected(entry.name)}
                      className={`-mx-2 block w-[calc(100%+1rem)] cursor-pointer border-s-2 px-2 pointer-coarse:py-2 text-start outline-none focus-visible:shadow-focus-ring ${on ? "border-code-keyword bg-code-text/10" : "border-transparent hover:bg-code-text/5"}`}
                    >
                      <TerminalLine line={entry.line} />
                      <span className="sr-only">: show the built JSON</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <TerminalLine line={indexLine} />
          </div>
        </section>
      </div>
      <div aria-live="polite" className="min-w-0">
        <CodeBlock
          title={`public/r/${item?.name}.json`}
          code={item?.json.trimEnd() ?? ""}
          language="json"
          collapseAfter={24}
          data-built-json={item?.name}
        />
      </div>
    </div>
  );
}
