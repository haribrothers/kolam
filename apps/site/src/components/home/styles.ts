// Styles the homepage sections share.

/** A section below the hero: the page width, a rule above it and the same padding. */
export const section = "border-border border-t px-4 py-18 md:px-6 md:py-28";

/** The column a section's content sits in. */
export const wrap = "mx-auto w-full max-w-page";

/** A section title. */
export const sectionTitle =
  "text-balance font-semibold text-[2rem] text-foreground leading-[1.05] tracking-[-0.03em] md:text-[2.75rem]";

/** The small mono line over a title. */
export const eyebrow = "mb-3.5 font-mono text-[0.8125rem] text-accent-text leading-[1.3]";

/** The lead under a title. */
export const sectionLead =
  "mt-3.5 max-w-[52ch] text-base text-muted-foreground leading-normal md:text-lg";

/** A section's heading row: the title block, and its link at the end on a wide screen. */
export const sectionHead = "mb-7 md:mb-10 md:flex md:items-end md:justify-between md:gap-6";

/** A tile's or cell's caption: its name in bold, then one sentence. */
export const caption =
  "relative z-1 m-0 max-w-[34ch] text-pretty px-5 pt-5 text-base text-muted-foreground leading-[1.45] md:px-6 md:pt-6 md:text-[1.0625rem] [&_b]:font-semibold [&_b]:text-foreground";

/** A toast as a floating piece: as wide as its text, without the close mark. */
export const plainToast = "w-auto [&>div]:pe-3.5 [&>div>span:last-child]:hidden";
