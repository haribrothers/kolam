// The pieces of the interactive terminal demos. A demo answers key presses and clicks, so it can't
// be a code block; it uses the same code tokens, dark in both colour modes.

/** Which line style a terminal line gets. */
export type LineTone = "command" | "ok" | "warn" | "fail" | "muted" | "prompt" | "plain";

/** The tone of a line of CLI output, from its first character. */
export function toneOf(line: string): LineTone {
  if (line.startsWith("$ ")) return "command";
  if (line.startsWith("✔")) return "ok";
  if (line.startsWith("!")) return "warn";
  if (line.startsWith("✖")) return "fail";
  if (line.startsWith("?")) return "prompt";
  return "plain";
}

const toneClass: Record<LineTone, string> = {
  command: "text-code-text",
  ok: "text-code-text",
  warn: "text-code-text",
  fail: "text-code-text",
  muted: "text-code-comment",
  prompt: "font-semibold text-code-text",
  plain: "text-code-text",
};

/** The colour of a line's leading mark: $ ✔ ! ✖ ?. */
const markClass: Partial<Record<LineTone, string>> = {
  command: "text-code-punctuation",
  ok: "text-code-success",
  warn: "text-code-warning",
  fail: "text-code-danger",
  prompt: "text-code-keyword",
};

/** One line of terminal output: its mark coloured by tone. Blank lines keep their height. */
export function TerminalLine({ line, tone }: { line: string; tone?: LineTone }) {
  const shown = tone ?? toneOf(line);
  const mark = markClass[shown];
  return (
    <div className={`min-h-[1lh] whitespace-pre ${toneClass[shown]}`}>
      {mark && line.length > 0 ? (
        <>
          <span className={mark}>{line.slice(0, 1)}</span>
          {line.slice(1)}
        </>
      ) : (
        line
      )}
    </div>
  );
}

/** A terminal window's title bar. */
export function TerminalBar({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-3 border-code-text/10 border-b px-4 py-2.5">
      <span aria-hidden="true" className="flex gap-1.5">
        <span className="size-2.5 rounded-full bg-code-comment/60" />
        <span className="size-2.5 rounded-full bg-code-comment/60" />
        <span className="size-2.5 rounded-full bg-code-comment/60" />
      </span>
      <span className="flex-1 truncate text-center font-mono text-code-comment text-xs">
        {title}
      </span>
      {/* Balances the dots, so the title sits in the middle. */}
      <span aria-hidden="true" className="w-10.5" />
    </div>
  );
}
