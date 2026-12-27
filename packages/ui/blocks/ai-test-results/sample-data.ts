// Sample content for a fictional product. Replace it with your own, or pass your own as props.

export interface TestResult {
  id: string;
  /** The test file, or the failing test, such as "seats.test.ts". */
  title: string;
  status: "passed" | "failed" | "skipped";
  /** How many tests the file holds. */
  tests?: number;
  durationMs?: number;
  /** What went wrong, such as "Expected 0, received 49". */
  message?: string;
  /** The expected and received lines, as a diff: "- Expected  0" and "+ Received  49". */
  diff?: string;
}

/** What the block shows for each prop it doesn't get. */
export const testResultsSample = {
  suite: "billing",
  passed: 24,
  failed: 1,
  durationMs: 1800,
  results: [
    {
      id: "invoice",
      title: "invoice.test.ts › charges seats added mid-month",
      status: "failed",
      durationMs: 64,
      message: "Expected 0, received 49",
      diff: "- Expected  0\n+ Received  49",
    },
    { id: "seats", title: "seats.test.ts", status: "passed", tests: 6, durationMs: 41 },
    { id: "prorate", title: "prorate.test.ts", status: "passed", tests: 9, durationMs: 77 },
    { id: "discounts", title: "discounts.test.ts", status: "passed", tests: 5, durationMs: 36 },
    { id: "currency", title: "currency.test.ts", status: "passed", tests: 4, durationMs: 12 },
  ] satisfies TestResult[],
};
