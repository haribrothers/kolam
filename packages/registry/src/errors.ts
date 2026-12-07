/** Error codes shared by the CLI, the MCP server and registry tools, with their CLI exit codes. */
export const exitCodes = {
  E_UNAUTHENTICATED: 3,
  E_FORBIDDEN: 3,
  E_NOT_FOUND: 1,
  E_VALIDATION: 1,
  E_REGISTRY: 1,
  E_INTEGRITY: 1,
  E_UNSAFE_ITEM: 1,
  E_UNSUPPORTED_SETUP: 1,
  E_ALREADY_SET_UP: 1,
  E_CONFIRM_REQUIRED: 1,
  E_PREVIEW_ITEM: 1,
  E_ITEM_IN_USE: 1,
  E_DIRTY_TREE: 1,
  E_SOURCE_NOT_ALLOWED: 1,
  E_RATE_LIMITED: 1,
  E_MERGE_UNRESOLVED: 2,
} as const;

export type ErrorCode = keyof typeof exitCodes;

export interface FieldError {
  path: string;
  message: string;
}

export class KolamError extends Error {
  readonly code: ErrorCode;
  readonly exitCode: number;
  readonly fields: FieldError[] | undefined;

  constructor(
    code: ErrorCode,
    message: string,
    options?: { fields?: FieldError[]; cause?: unknown },
  ) {
    super(message, options?.cause === undefined ? undefined : { cause: options.cause });
    this.name = "KolamError";
    this.code = code;
    this.exitCode = exitCodes[code];
    this.fields = options?.fields;
  }
}

export function isKolamError(error: unknown): error is KolamError {
  return error instanceof KolamError;
}
