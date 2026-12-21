// Sample content for a fictional product. Replace it with your own, or pass your own as props.

export interface ContextPart {
  label: string;
  tokens: number;
}

/** What the block shows for each prop it doesn't get. */
export const contextSample = {
  used: 124_000,
  total: 200_000,
  breakdown: [
    { label: "Messages", tokens: 71_000 },
    { label: "Files", tokens: 38_000 },
    { label: "Tool results", tokens: 15_000 },
  ] satisfies ContextPart[],
  note: "Over 80%, earlier messages are summarised to make room.",
};
