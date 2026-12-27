// Sample content for a fictional product. Replace it with your own, or pass your own as props.

export interface OnboardingStep {
  title: string;
  done: boolean;
  /** About how long the step takes. The open steps' minutes add up in the heading. */
  minutes: number;
  /** What its link says while it is open, such as "Set up". */
  action: string;
  /** Takes people to the step. */
  onAction?: () => void;
}

export interface OnboardingTip {
  title: string;
  text: string;
  /** What its button says. */
  action: string;
}

/** What the block shows when it gets no `steps` of its own. */
export const lumen = {
  title: "Get started with Lumen",
  steps: [
    { title: "Create your workspace", done: true, minutes: 1, action: "Create" },
    { title: "Invite a teammate", done: true, minutes: 1, action: "Invite" },
    { title: "Connect a data source", done: true, minutes: 3, action: "Connect" },
    { title: "Build your first dashboard", done: false, minutes: 5, action: "Start building" },
    { title: "Turn on weekly email digest", done: false, minutes: 1, action: "Set up" },
  ] as OnboardingStep[],
  tip: {
    title: "Press ⌘K anywhere to jump to a dashboard, metric or teammate.",
    text: "Most people who do this in week one never go back to the sidebar.",
    action: "Try it",
  } as OnboardingTip,
};
