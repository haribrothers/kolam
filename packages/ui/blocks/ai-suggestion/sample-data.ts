// Sample content for a fictional product. Replace it with your own, or pass your own as props.

export interface Suggestion {
  text: string;
  /** A line under the title, on cards. */
  description?: string;
}

/** What the block shows for each prop it doesn't get. */
export const suggestionSamples: Record<"chips" | "cards", Suggestion[]> & {
  inline: { value: string; completion: Suggestion[] };
} = {
  chips: [
    { text: "Summarise this thread" },
    { text: "Draft a reply to Asha" },
    { text: "List the open questions" },
  ],
  cards: [
    { text: "Write a release note", description: "From the last 10 merged changes" },
    { text: "Plan the Team pricing page", description: "Seat price, yearly discount and FAQ" },
    { text: "Find churn reasons", description: "In the 40 cancellations since October" },
    { text: "Tidy the roadmap", description: "Merge duplicates and flag stale items" },
  ],
  inline: { value: "Draft the changelog", completion: [{ text: " for the March release" }] },
};
