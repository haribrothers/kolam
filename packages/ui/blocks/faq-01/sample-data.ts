// Sample content for a fictional product. Replace it with your own, or pass your own as props.

export interface Question {
  question: string;
  answer: string;
}

/** A sentence with a link in it: the text before the link, the link, and the text after it. */
export interface Support {
  before: string;
  link: { label: string; href: string };
  after: string;
}

/** What the block shows when it gets no `items` of its own. */
export const lumen = {
  title: "Questions, answered",
  support: {
    before: "Can’t find what you need?",
    link: { label: "Write to support", href: "#support" },
    after: "and a person replies within a day.",
  } as Support,
  items: [
    {
      question: "Can I change plans later?",
      answer:
        "Yes. Upgrade or downgrade any time from Billing. We prorate the difference to the day.",
    },
    {
      question: "Where is my data stored?",
      answer:
        "In the region you pick when you create your workspace, the EU or the US. It is encrypted at rest and in transit.",
    },
    {
      question: "Do you offer discounts for non-profits?",
      answer: "Yes, half off any paid plan. Write to support from your organisation’s address.",
    },
    {
      question: "What happens when my trial ends?",
      answer:
        "Your workspace moves to Starter. Nothing is deleted, and you can upgrade again when you are ready.",
    },
    {
      question: "Can I self-host Lumen?",
      answer: "Not today. Lumen runs in our cloud, and you can export everything at any time.",
    },
  ] as Question[],
};
