// Sample content for a fictional product. Replace it with your own, or pass your own as props.

export interface PromptAttachment {
  id: string;
  /** The file name, such as "launch-notes.md". */
  name: string;
  /** The type and size, such as "Markdown · 6 KB". */
  detail?: string;
  kind?: "file" | "image";
  /** The picture, for an image. */
  src?: string;
  /** 0–100 while it uploads. */
  progress?: number;
  /** What went wrong, in a few words. */
  error?: string;
}

export interface Mention {
  id: string;
  label: string;
  /** What it is, such as a person or a file; shown beside it in the list. */
  kind?: "person" | "file";
}

/** What the block shows for each prop it doesn't get. */
export const promptSample = {
  value: "Turn these into a short launch post for the Team plan, under 150 words.",
  attachments: [
    { id: "launch-notes", name: "launch-notes.md", detail: "Markdown · 6 KB" },
  ] satisfies PromptAttachment[],
  note: "Acme Assistant can make mistakes. Check what it changes before you ship.",
  mentions: [
    { id: "asha", label: "Asha Rao", kind: "person" },
    { id: "ravi", label: "Ravi K", kind: "person" },
    { id: "pricing", label: "pricing.tsx", kind: "file" },
  ] satisfies Mention[],
};
