// Sample content for a fictional product. Replace it with your own, or pass your own as props.

export interface HeroLink {
  label: string;
  href: string;
}

/** The product's name and the links of the navigation bar. */
export const navigation = {
  brand: "Lumen",
  links: [
    { label: "Product", href: "#product" },
    { label: "Customers", href: "#customers" },
    { label: "Pricing", href: "#pricing" },
    { label: "Docs", href: "#docs" },
  ] as HeroLink[],
  signIn: { label: "Sign in", href: "#sign-in" } as HeroLink,
  getStarted: { label: "Get started", href: "#get-started" } as HeroLink,
};

/** What the hero says when it gets no `title` of its own. */
export const lumen = {
  announcement: {
    badge: "New",
    label: "Lumen 2.0: AI insights for every chart",
    href: "#lumen-2",
  },
  title: "The metrics your whole team actually reads",
  subtitle:
    "One dashboard for product, revenue and support. Set it up in ten minutes, no SQL needed.",
  primaryAction: { label: "Start free trial", href: "#trial" } as HeroLink,
  secondaryAction: { label: "Watch the 2-min demo", href: "#demo" } as HeroLink,
  logos: ["Northwind", "Tidewater", "Brightpath", "Kestrel", "Orbit Freight", "Saffron"],
};
