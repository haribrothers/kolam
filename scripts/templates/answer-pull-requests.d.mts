export function answer(main: string): string;
export function answerPullRequests(options: {
  main: string;
  mirrors: readonly string[];
  token: string;
  request?: typeof fetch;
}): Promise<string[]>;
