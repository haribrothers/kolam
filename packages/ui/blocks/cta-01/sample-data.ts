// Sample content for a fictional product. Replace it with your own, or pass your own as props.

export interface CtaLink {
  label: string;
  href: string;
}

/** What the band says when it gets no `title` of its own. */
export const lumen = {
  title: "Your first dashboard is ten minutes away",
  subtitle: "Free for up to 3 dashboards. No credit card.",
  primaryAction: { label: "Start free", href: "#start" } as CtaLink,
  secondaryAction: { label: "Talk to sales", href: "#sales" } as CtaLink,
};
