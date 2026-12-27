// Sample content for a fictional product. Replace it with your own, or pass your own as props.
import type { ChatMessage } from "./chat-types";

/** What the block shows for each prop it doesn't get. */
export const messageSample: ChatMessage = {
  id: "m2",
  role: "assistant",
  runId: "run-7f2",
  parts: [
    {
      type: "reasoning",
      durationMs: 12_000,
      text: "The page needs the seat price, the yearly discount and a worked example. The pricing docs have the prices; the billing FAQ says how added seats are charged.",
    },
    {
      type: "tool-call",
      id: "t1",
      tool: "search_docs",
      label: "Searched the docs",
      detail: "seat pricing",
      status: "succeeded",
      durationMs: 1100,
      input: { query: "seat pricing team plan" },
      output: { results: 6 },
    },
    {
      type: "tool-call",
      id: "t2",
      tool: "read_pages",
      label: "Read 2 pages",
      status: "succeeded",
      durationMs: 600,
      input: { urls: ["https://acme.dev/pricing", "https://acme.dev/billing-faq"] },
    },
    {
      type: "text",
      text: "Lead with the seat price: **$12 per seat a month**, or $9.60 billed yearly. Seats added mid-month are charged only for the days left [1], so the page can promise no surprise bills.\n\nI'd put the page in this order:\n\n1. The seat price, with the yearly saving under it\n2. A slider from 5 to 100 seats with the total\n3. Three questions: adding seats, removing them, and switching plans",
    },
    {
      type: "source",
      id: "billing-faq",
      title: "Billing FAQ · Adding seats",
      url: "https://acme.dev/billing-faq",
      excerpt:
        "Seats you add partway through a month are billed for the days left in it, on your next invoice.",
    },
    { type: "source", id: "pricing", title: "Plans and pricing", url: "https://acme.dev/pricing" },
  ],
};
