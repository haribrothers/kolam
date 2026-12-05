import { isKolamError, type KolamError } from "@kolamui/registry";

type Stream = { write(text: string): unknown; isTTY?: boolean };

/** Where a command writes: human lines, and the `--json` envelope when asked for. */
export interface Output {
  readonly json: boolean;
  /** A plain line (headers, lists). */
  line(text?: string): void;
  /** ✔ in the success colour. */
  ok(text: string): void;
  /** ! in the warning colour; never changes the exit code (except with --strict). */
  warn(text: string): void;
  /** ✖ in the danger colour. */
  fail(text: string): void;
  /** Muted text, such as hints after a label. */
  muted(text: string): string;
  bold(text: string): string;
  /** Text in the danger colour, such as a summary with errors. */
  danger(text: string): string;
  /** Text in the warning colour, such as a summary with only warnings. */
  caution(text: string): string;
  /** Number of ! lines written, for --strict. */
  readonly warnings: number;
}

export interface OutputOptions {
  json: boolean;
  stdout?: Stream;
  stderr?: Stream;
  env?: Readonly<Record<string, string | undefined>>;
}

const codes = { green: 32, yellow: 33, red: 31, dim: 2, bold: 1 } as const;

/**
 * Human output goes to stdout, or to stderr under `--json` so stdout holds only the envelope.
 * Colours are off when NO_COLOR is set or the stream is not a terminal.
 */
export function createOutput(options: OutputOptions): Output {
  const env = options.env ?? process.env;
  const stream = options.json
    ? (options.stderr ?? process.stderr)
    : (options.stdout ?? process.stdout);
  const colour = Boolean(stream.isTTY) && env.NO_COLOR === undefined;
  const paint = (code: number, text: string) => (colour ? `\u001b[${code}m${text}\u001b[0m` : text);
  let warnings = 0;
  const write = (text: string) => stream.write(`${text}\n`);
  return {
    json: options.json,
    line: (text = "") => write(text),
    ok: (text) => write(`${paint(codes.green, "✔")} ${text}`),
    warn: (text) => {
      warnings++;
      write(`${paint(codes.yellow, "!")} ${text}`);
    },
    fail: (text) => write(`${paint(codes.red, "✖")} ${text}`),
    muted: (text) => paint(codes.dim, text),
    bold: (text) => paint(codes.bold, text),
    danger: (text) => paint(codes.red, text),
    caution: (text) => paint(codes.yellow, text),
    get warnings() {
      return warnings;
    },
  };
}

/** The one JSON object `--json` writes to stdout. */
export interface Envelope {
  ok: boolean;
  command: string;
  cliVersion: string;
  result?: unknown;
  error?: { code: string; message: string; fields?: { path: string; message: string }[] };
}

export function errorEnvelope(command: string, cliVersion: string, error: KolamError): Envelope {
  return {
    ok: false,
    command,
    cliVersion,
    error: {
      code: error.code,
      message: error.message,
      ...(error.fields ? { fields: error.fields } : {}),
    },
  };
}

export function asKolamError(error: unknown): KolamError | undefined {
  return isKolamError(error) ? error : undefined;
}
