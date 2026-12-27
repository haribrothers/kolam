// Sample content for a fictional product. Replace it with your own, or pass your own as props.

export interface PlanStep {
  title: string;
  status: "done" | "current" | "next";
  /** A few words after the status, such as "4 files". */
  note?: string;
}

/** What the block shows for each prop it doesn't get. */
export const planSample = {
  title: "Move billing to seats",
  steps: [
    { title: "Read the current billing code", status: "done", note: "4 files" },
    { title: "Add a seats column to subscriptions", status: "done", note: "1 migration" },
    { title: "Charge price × seats at checkout", status: "current" },
    { title: "Prorate seats added mid-month", status: "next" },
    { title: "Update the pricing page copy", status: "next" },
  ] satisfies PlanStep[],
};
