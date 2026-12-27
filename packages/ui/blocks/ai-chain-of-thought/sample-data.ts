// Sample content for a fictional product. Replace it with your own, or pass your own as props.
import type { IconName } from "../../src/icon";

export interface ThoughtStep {
  /** Default: a dot. */
  icon?: IconName;
  title: string;
  /** What the step looked at, shown as chips, such as "acme.dev/pricing". */
  sources?: string[];
}

/** What the block shows for each prop it doesn't get. */
export const chainSample = {
  summary: "Checked 3 plans and 2 discounts",
  steps: [
    {
      icon: "search",
      title: "Looked up the current plan prices",
      sources: ["acme.dev/pricing", "acme.dev/billing-faq"],
    },
    { icon: "tag", title: "Found a 20% yearly discount on Team and Business" },
    { icon: "list", title: "Worked out both totals for 25 seats over a year" },
  ] satisfies ThoughtStep[],
  answer: "Team comes to $2,880 a year for 25 seats, and Business to $5,760.",
};
