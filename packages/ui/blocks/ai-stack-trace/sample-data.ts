// Sample content for a fictional product. Replace it with your own, or pass your own as props.

export interface StackFrame {
  /** The function, such as "createInvoice". */
  fn: string;
  file: string;
  line: number;
  column: number;
  /** True for the app's own code; false for node_modules and the runtime. */
  own: boolean;
}

/** What the block shows for each prop it doesn't get. */
export const stackTraceSample = {
  error: "TypeError: Cannot read properties of undefined (reading 'seats')",
  frames: [
    { fn: "create_invoice", file: "src/billing/invoice.ts", line: 42, column: 31, own: true },
    { fn: "chargeCheckout", file: "src/billing/checkout.ts", line: 18, column: 9, own: true },
    {
      fn: "Layer.handle",
      file: "node_modules/router/lib/layer.js",
      line: 152,
      column: 17,
      own: false,
    },
    { fn: "next", file: "node_modules/router/lib/route.js", line: 157, column: 13, own: false },
    {
      fn: "Route.dispatch",
      file: "node_modules/router/lib/route.js",
      line: 117,
      column: 3,
      own: false,
    },
    { fn: "handle", file: "node_modules/router/index.js", line: 435, column: 11, own: false },
    { fn: "trimPrefix", file: "node_modules/router/index.js", line: 328, column: 13, own: false },
    {
      fn: "processParams",
      file: "node_modules/router/index.js",
      line: 582,
      column: 12,
      own: false,
    },
    {
      fn: "process.processTicksAndRejections",
      file: "node:internal/process/task_queues",
      line: 95,
      column: 5,
      own: false,
    },
  ] satisfies StackFrame[],
};
