// Sample content for a fictional product. Replace it with your own, or pass your own as props.
import type { Source } from "./site";

/** What the block shows for each prop it doesn't get. */
export const sourcesSample: Source[] = [
  { id: "pricing", title: "Plans and pricing", url: "https://acme.dev/pricing" },
  {
    id: "billing-faq",
    title: "Billing FAQ · Adding seats",
    url: "https://acme.dev/billing-faq",
    excerpt:
      "Seats you add partway through a month are billed for the days left in it, on your next invoice.",
  },
  { id: "changelog", title: "Changelog · Yearly billing", url: "https://docs.acme.dev/changelog" },
  {
    id: "survey",
    title: "Pricing page survey, November",
    url: "https://research.northwind.io/pricing-survey",
  },
];
