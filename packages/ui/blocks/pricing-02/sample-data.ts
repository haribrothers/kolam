// Sample content for a fictional product. Replace it with your own, or pass your own as props.

export interface PricingLink {
  label: string;
  href: string;
}

export interface Plan {
  name: string;
  /** The price per month when it is paid monthly. */
  monthly: number;
  /** The price per month when it is paid yearly. */
  yearly: number;
  /** What the price is for, beside it. The part before " / " ends the "Billed yearly" line. */
  unit: string;
  /** A line under the price that always shows, in place of the "Billed yearly" line. */
  note?: string;
  /** Replaces the "Billed yearly: $468 per seat." line, which shows with yearly prices only. */
  yearlyNote?: string;
  features: string[];
  action: PricingLink;
  /** The plan that stands out: the dark card, with the accent button. */
  highlighted?: boolean;
  /** A badge on the highlighted plan, such as "Most popular". */
  badge?: string;
}

/** What the block shows when it gets no `plans` of its own. */
export const lumen = {
  title: "Simple pricing that grows with you",
  saving: "Save 20%",
  plans: [
    {
      name: "Starter",
      monthly: 0,
      yearly: 0,
      unit: "forever",
      note: "For side projects and trying things out.",
      features: ["3 dashboards", "1 data source", "Community support"],
      action: { label: "Start for free", href: "#start" },
    },
    {
      name: "Pro",
      monthly: 49,
      yearly: 39,
      unit: "per seat / month",
      features: ["Unlimited dashboards", "All data sources", "AI insights", "Email support"],
      action: { label: "Start 14-day trial", href: "#trial" },
      highlighted: true,
      badge: "Most popular",
    },
    {
      name: "Team",
      monthly: 99,
      yearly: 79,
      unit: "per seat / month",
      features: [
        "Everything in Pro",
        "SSO and audit log",
        "Row-level permissions",
        "Priority support",
      ],
      action: { label: "Contact sales", href: "#sales" },
    },
  ] as Plan[],
};
