// Sample content for a fictional product. Replace it with your own, or pass your own as props.

export interface ChangedFile {
  /** The path from the project's root, such as "src/billing/checkout.ts". */
  path: string;
  status: "added" | "changed" | "deleted";
  additions: number;
  deletions: number;
}

/** What the block shows for each prop it doesn't get. */
export const fileTreeSample: ChangedFile[] = [
  { path: "src/billing/checkout.ts", status: "changed", additions: 12, deletions: 3 },
  { path: "src/billing/seats.ts", status: "added", additions: 64, deletions: 0 },
  { path: "src/billing/legacy-plans.ts", status: "deleted", additions: 0, deletions: 120 },
  { path: "src/pages/pricing.tsx", status: "changed", additions: 8, deletions: 8 },
];
