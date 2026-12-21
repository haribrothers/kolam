// Sample content for a fictional product. Replace it with your own, or pass your own as props.

export interface QueueItem {
  id: string;
  title: string;
  done: boolean;
}

/** What the block shows for each prop it doesn't get. */
export const queueSample = {
  items: [
    { id: "q1", title: "Read the seat pricing spec", done: true },
    { id: "q2", title: "Add seats to the plan schema", done: true },
    { id: "q3", title: "Update checkout to charge per seat", done: false },
    { id: "q4", title: "Prorate seats added mid-month", done: false },
    { id: "q5", title: "Write tests for yearly billing", done: false },
  ] satisfies QueueItem[],
  currentId: "q3",
};
