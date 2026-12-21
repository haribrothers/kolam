// Sample content for a fictional product. Replace it with your own, or pass your own as props.

/** Where a tool call is: the words shown are "Waiting", "Running", "Done", "Failed" and "Denied". */
export type ToolCallStatus =
  | "pending"
  | "running"
  | "awaiting-approval"
  | "succeeded"
  | "failed"
  | "denied";

/** What the block shows for each prop it doesn't get. */
export const toolSample = {
  name: "create_invoice",
  status: "succeeded" as ToolCallStatus,
  durationMs: 900,
  input: { customer: "Saffron Cafe", seats: 12 },
  output: { id: "INV-0042", status: "draft" },
};
