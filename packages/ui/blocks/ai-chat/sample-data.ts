// Sample content for a fictional product. Replace it with your own, or pass your own as props.
import type { ChatMessage } from "../ai-message/chat-types";
import { messageSample } from "../ai-message/sample-data";
import type { Suggestion } from "../ai-suggestion/ai-suggestion";

/** What the block shows for each prop it doesn't get. */
export const chatSample = {
  title: "Plan the Team pricing page",
  day: "Today",
  messages: [
    {
      id: "m1",
      role: "user",
      parts: [
        {
          type: "text",
          text: "We're launching per-seat pricing for the Team plan next month. What should the pricing page say about seats?",
        },
      ],
    },
    messageSample,
  ] satisfies ChatMessage[],
  suggestions: [
    { text: "Draft the hero copy" },
    { text: "Write the seat FAQ" },
    { text: "Compare with Business" },
  ] satisfies Suggestion[],
  empty: {
    heading: "What are we working on?",
    suggestions: [
      { text: "Plan the Team pricing page", description: "Seat price, yearly discount and FAQ" },
      { text: "Write a release note", description: "From the last 10 merged changes" },
      { text: "Find churn reasons", description: "In the 40 cancellations since October" },
      { text: "Draft a reply to Asha", description: "About moving her team to yearly billing" },
    ] satisfies Suggestion[],
  },
};
