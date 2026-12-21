// Sample content for a fictional product. Replace it with your own, or pass your own as props.

export interface TaskStep {
  title: string;
  status: "done" | "current";
  /** Files the step changed, such as "checkout.ts +12 −3". */
  files?: string[];
}

/** What the block shows for each prop it doesn't get. */
export const taskSample = {
  title: "Updating the checkout",
  elapsed: "0:42",
  running: true,
  steps: [
    { title: "Read checkout.ts and plans.ts", status: "done" },
    {
      title: "Changed the price to price × seats",
      status: "done",
      files: ["checkout.ts +12 −3"],
    },
    { title: "Updating the order summary", status: "current" },
  ] satisfies TaskStep[],
};
