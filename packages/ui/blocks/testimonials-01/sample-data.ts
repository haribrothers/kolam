// Sample content for a fictional product. Replace it with your own, or pass your own as props.

export interface Testimonial {
  /** What they said, without quotation marks. */
  quote: string;
  name: string;
  /** Their role and company. */
  role: string;
  /** The address of their photo. Their initials show without one. */
  photo?: string;
  /** Out of 5. Without it the card has no stars. */
  rating?: number;
}

/** What the block shows when it gets no `testimonials` of its own. */
export const lumen = {
  testimonials: [
    {
      quote:
        "We replaced three tools and a spreadsheet. Standup now starts with the same numbers for everyone.",
      name: "Ana Ribeiro",
      role: "VP Engineering, Northwind Labs",
      rating: 5,
    },
    {
      quote:
        "The AI notes catch things I’d miss. Last week it flagged a churn spike before our CSMs did.",
      name: "Leo Park",
      role: "CTO, Mango Mobility",
      rating: 5,
    },
    {
      quote:
        "Setup took one call. Our finance team built their own board without asking engineering.",
      name: "Rohan Mehta",
      role: "Design lead, Saffron Health",
      rating: 5,
    },
  ] as Testimonial[],
  logosLabel: "Used by product teams at",
  logos: [
    "Northwind",
    "Tidewater",
    "Brightpath",
    "Kestrel Bank",
    "Orbit Freight",
    "Saffron Health",
  ],
};
