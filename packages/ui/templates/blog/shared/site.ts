// Who writes this blog and what surrounds the posts, for a made-up author. Change it here; every
// page reads it.

export const author = {
  name: "Meera Iyer",
  bio: "Design systems at Kolam. I write about tokens, theming and the occasional kolam. Chennai.",
};

export interface SitePage {
  label: string;
  href: string;
}

/** The header's pages, in order. */
export const pages = [
  { label: "Writing", href: "/" },
  { label: "Work", href: "/work" },
  { label: "Talks", href: "/talks" },
  { label: "About", href: "/about" },
] as const satisfies readonly SitePage[];

export const newsletter = {
  title: "Get new posts by email",
  text: "About twice a month. No spam.",
  readers: "Join 3,240 readers",
};

export const selectedWork: { title: string; year: string; colour: string }[] = [
  { title: "Kolam Dark theme", year: "2026", colour: "var(--primary)" },
  { title: "Line-art loaders", year: "2026", colour: "var(--chart-1)" },
  { title: "Chart palette v2", year: "2026", colour: "var(--chart-2)" },
];

/**
 * Gets each address someone subscribes with. Send it to your newsletter service here; when that
 * fails, throw, and the form asks them to try again.
 */
export async function subscribe(email: string): Promise<void> {
  void email;
}
