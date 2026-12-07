import type { InitOutputs } from "./init-output.ts";

/** A row of the file table `kolam init` prints. */
export interface InitFile {
  path: string;
  label: string;
  status: "New" | "Edited" | "Kept";
}

export interface InitRun {
  /** The version line init prints first, such as "kolam 1.0.0". */
  versionLine: string;
  /** The project checks init prints before its questions. */
  checks: string[];
  /** What init prints after the last answer: the file table and the next step. */
  after: string[];
  /** The framework the first check names, such as "Next.js 16". */
  framework: string;
  files: InitFile[];
  /** The kolam.json a run with every default writes. */
  kolamJson: string;
}

/** The rows of the file table `kolam init` prints: path, what it is, New / Edited / Kept. */
export function filesFromLines(lines: readonly string[]): InitFile[] {
  return lines.flatMap((line) => {
    const match = /^ {2}(\S+) {2,}(.+?) {2,}(New|Edited|Kept)$/.exec(line);
    return match
      ? [
          {
            path: match[1] as string,
            label: match[2] as string,
            status: match[3] as InitFile["status"],
          },
        ]
      : [];
  });
}

/**
 * The parts of the recorded `kolam init --yes` run in a Next.js project that the replay shows.
 * The run is recorded from the CLI before every site build, so the page can't fall behind it.
 */
export function initRun(outputs: InitOutputs): InitRun {
  const output = outputs.frameworks.next;
  const lines = output.lines ?? [];
  const versionLine = /^kolam \S+$/.test(lines[0] ?? "") ? (lines[0] as string) : "";
  const rest = versionLine ? lines.slice(1) : lines;
  const blank = rest.indexOf("");
  const checks = blank === -1 ? rest : rest.slice(0, blank);
  return {
    versionLine,
    checks,
    after: blank === -1 ? [] : rest.slice(blank + 1),
    framework: /^✔ (.+?) \(/.exec(checks[0] ?? "")?.[1] ?? "React",
    files: filesFromLines(lines),
    kolamJson: JSON.stringify(output.config ?? {}, null, 2),
  };
}
