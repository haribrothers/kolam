// Sample content for a fictional product. Replace it with your own, or pass your own as props.

export interface HeroLink {
  label: string;
  href: string;
}

/** What the hero says when it gets no `title` of its own. */
export const lumen = {
  announcement: { badge: "New", label: "Lumen 2.0 is live", href: "#lumen-2" },
  title: "See every metric your team cares about, in one place",
  subtitle:
    "Lumen connects product, billing and support data, so the numbers in standup match the board deck.",
  primaryAction: { label: "Start free trial", href: "#trial" } as HeroLink,
  secondaryAction: { label: "Book a demo", href: "#demo" } as HeroLink,
  proof: {
    people: ["Meera Iyer", "Kenji Sato", "Sofia Costa", "Lucas Meyer"],
    label: "Trusted by 2,400 teams · 4.9 on G2",
  },
};

/** The numbers in the product shot. */
export const stats = [
  { label: "MRR", value: 84200, display: "$84.2k", delta: 6.1, deltaText: "+6.1%" },
  { label: "Active users", value: 12480, display: "12,480", delta: 3.4, deltaText: "+3.4%" },
  { label: "Net revenue retention", value: 118, display: "118%", delta: 2, deltaText: "+2 pts" },
];

/** Monthly recurring revenue in the product shot's chart, in thousands of dollars. */
export const revenue = [
  { month: "Jan", revenue: 38 },
  { month: "Feb", revenue: 43 },
  { month: "Mar", revenue: 50 },
  { month: "Apr", revenue: 49 },
  { month: "May", revenue: 54 },
  { month: "Jun", revenue: 61 },
  { month: "Jul", revenue: 66 },
  { month: "Aug", revenue: 65 },
  { month: "Sep", revenue: 70 },
  { month: "Oct", revenue: 75 },
  { month: "Nov", revenue: 76 },
  { month: "Dec", revenue: 84 },
];
