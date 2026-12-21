// Sample content for a fictional product. Replace it with your own, or pass your own as props.

/** What the block shows for each prop it doesn't get. */
export const terminalSample = {
  command: "pnpm test billing",
  running: true,
  elapsed: "0:08",
  lines: [
    "> lumen@2.4.0 test /workspace/lumen",
    "> vitest run billing",
    "",
    " RUN  v3.2.4 /workspace/lumen",
    "",
    " ✓ billing/seats.test.ts (6 tests) 41 ms",
    " ✓ billing/prorate.test.ts (9 tests) 77 ms",
    " ✓ billing/currency.test.ts (4 tests) 12 ms",
    " ✓ billing/discounts.test.ts (5 tests) 36 ms",
    " ✖ billing/invoice.test.ts > totals > charges seats added mid-month",
    "   → expected 0 to be 49",
    " ❯ billing/yearly.test.ts (3 tests)",
  ],
};
