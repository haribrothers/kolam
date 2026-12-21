// Sample content for a fictional product. Replace it with your own, or pass your own as props.

export interface Source {
  id: string;
  title: string;
  url: string;
  /** A line quoted from the source. */
  excerpt?: string;
}

/** What the block shows for each prop it doesn't get. */
export const citationSample = {
  number: 1,
  source: {
    id: "billing-faq",
    title: "Billing FAQ · Adding seats",
    url: "https://acme.dev/billing-faq",
    excerpt:
      "Seats you add partway through a month are billed for the days left in it, on your next invoice.",
  } satisfies Source,
};
