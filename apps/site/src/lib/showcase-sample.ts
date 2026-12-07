import type { ShowcaseEntry } from "./showcase.ts";

/**
 * Made-up sites for the showcase's states sheet and tests. They are samples on reserved example
 * domains and are never listed on the showcase itself.
 */
export const sampleShowcaseEntries: Omit<ShowcaseEntry, "image">[] = [
  {
    name: "Sample launch page",
    url: "https://launch.example",
    category: "marketing",
    theme: "Kolam",
  },
  {
    name: "Sample metrics",
    url: "https://metrics.example",
    category: "dashboard",
    theme: "Peacock",
  },
  {
    name: "Sample store",
    url: "https://store.example",
    category: "ecommerce",
    theme: "Turmeric",
  },
  {
    name: "Sample assistant",
    url: "https://assistant.example",
    category: "ai",
    theme: "Neel",
  },
  {
    name: "Sample handbook",
    url: "https://handbook.example",
    category: "docs",
    theme: "Neutral",
  },
  {
    name: "Sample studio site",
    url: "https://agency.example",
    category: "marketing",
    theme: "Kolam",
  },
];
