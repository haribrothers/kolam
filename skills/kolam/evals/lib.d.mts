export const evalsDir: string;
export const skillDir: string;
export const repoRoot: string;
export const cliBin: string;
export const kolamSchema: string;

export interface EvalTask {
  id: string;
  task: string;
  fixture: string;
  setup?: unknown[];
  reference?: unknown[];
  checks: { type: string; [key: string]: unknown }[];
  file: string;
}

export interface SkillFile {
  path: string;
  content: string;
}

export interface KnownNames {
  globalOptions: Set<string>;
  commands: Map<string, { options: Set<string>; subcommands: Map<string, Set<string>> }>;
  keys: Set<string>;
  tools: Set<string>;
}

export interface LintProblem {
  file: string;
  line: number;
  message: string;
}

export interface EvalResult {
  id: string;
  passed: boolean;
  failures: string[];
}

export interface EvalSummary {
  total: number;
  passed: number;
  rate: number;
  passRate: number;
  ok: boolean;
  failing: { id: string; failures: string[] }[];
}

export function importFromCli(specifier: string): Promise<unknown>;
export function loadConfig(dir?: string): Promise<Record<string, unknown>>;
export function loadTasks(dir?: string): Promise<EvalTask[]>;
export function skillFiles(dir?: string): Promise<SkillFile[]>;
export function knownNames(): Promise<KnownNames>;
export function lintSkill(files: SkillFile[], known: KnownNames): LintProblem[];
export function summarize(results: EvalResult[], passRate: number): EvalSummary;
export function issueBody(
  summary: EvalSummary,
  options?: { mode?: string; runUrl?: string },
): string;
