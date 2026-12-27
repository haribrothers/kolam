// Sample content for a fictional product. Replace it with your own, or pass your own as props.
// The model names are placeholders: put in the models your app offers.

export interface ModelOption {
  value: string;
  label: string;
  /** One line on what it is for, such as "Best for most work". */
  description?: string;
}

export type Effort = "quick" | "balanced" | "thorough";

/** What the block shows for each prop it doesn't get. */
export const modelSample = {
  models: [
    { value: "model", label: "[MODEL NAME]", description: "Best for most work" },
    { value: "fast", label: "[FAST MODEL]", description: "Quick answers to short questions" },
    { value: "large", label: "[LARGE MODEL]", description: "Long, careful work on hard problems" },
  ] satisfies ModelOption[],
  model: "model",
  effort: "balanced" as Effort,
};
