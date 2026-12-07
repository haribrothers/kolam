import { updateDemo } from "./content";

/**
 * The terminal of the "Update without losing your edits" card: the command, then its output. With
 * motion the output is typed in from the left, held and typed again; still, it shows in full.
 */
export function UpdateTerminal() {
  return (
    <div
      data-slot="update-terminal"
      className="absolute inset-3 flex flex-col overflow-hidden rounded-card bg-code-surface font-mono text-code-text text-xs md:inset-4 md:text-[0.78125rem]"
    >
      {/* Screen readers get the whole transcript once; the typing is only drawn. */}
      <p className="sr-only">
        {`$ ${updateDemo.command}. `}
        {updateDemo.output
          .map((line) => (line.tone === "success" ? `✔ ${line.text}` : line.text))
          .join(". ")}
      </p>
      <div aria-hidden="true" className="flex min-h-0 flex-1 flex-col">
        <div className="border-code-comment/30 border-b px-3 py-2.5 md:px-3.5">
          <span className="me-2 text-code-comment">$</span>
          <span data-slot="terminal-command">{updateDemo.command}</span>
        </div>
        <ol
          data-slot="terminal-output"
          className="home-type flex flex-col px-3 py-2.5 leading-[1.7] md:px-3.5 md:py-3 md:leading-[1.8]"
        >
          {updateDemo.output.map((line) => (
            <li
              key={line.text}
              className={`flex items-center gap-2 whitespace-nowrap ${line.tone === "comment" ? "text-code-comment" : ""}`}
            >
              {line.tone === "success" ? <span className="text-code-success">✔</span> : null}
              {line.text}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
