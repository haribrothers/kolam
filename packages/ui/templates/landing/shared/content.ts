// Everything the page says, for a fictional product. Change it here; the sections read it.
import type { Feature } from "../../../blocks/features-02/sample-data";
import type { FooterColumn, FooterLink } from "../../../blocks/footer-02/sample-data";
import type { Plan } from "../../../blocks/pricing-02/sample-data";
import type { Testimonial } from "../../../blocks/testimonials-01/sample-data";

export interface PageLink {
  label: string;
  href: string;
}

/** The header. A link to a section of this page, such as `#pricing`, scrolls to it. */
export const header = {
  brand: "Lumen",
  links: [
    { label: "Features", href: "#features" },
    { label: "Pricing", href: "#pricing" },
    { label: "Customers", href: "#customers" },
    { label: "Docs", href: "#docs" },
  ] as PageLink[],
  signIn: { label: "Sign in", href: "#sign-in" } as PageLink,
  start: { label: "Start free", href: "#pricing" } as PageLink,
};

export const hero = {
  announcement: { badge: "New", label: "AI insights for every chart", href: "#features" },
  title: "The metrics your whole team actually reads",
  subtitle:
    "One dashboard for product, revenue and support. Set it up in ten minutes, no SQL needed.",
  primaryAction: { label: "Start free trial", href: "#pricing" } as PageLink,
  secondaryAction: { label: "Watch the 2-min demo", href: "#demo" } as PageLink,
  note: "Free for 3 dashboards · No card needed",
};

/** What the picture of the product shows. */
export const product = {
  stats: [
    { label: "MRR", value: 84.2, unit: "money", delta: 6.1, deltaText: "+6.1%" },
    { label: "New customers", value: 312, unit: "count", delta: 12, deltaText: "+12%" },
    { label: "Churn", value: 1.8, unit: "percent", delta: -0.3, deltaText: "−0.3 pts" },
    { label: "Active users", value: 12_480, unit: "count", delta: 3.4, deltaText: "+3.4%" },
  ] as const,
  revenue: [
    { month: "Dec", revenue: 38.2 },
    { month: "Jan", revenue: 41.6 },
    { month: "Feb", revenue: 44.9 },
    { month: "Mar", revenue: 44.1 },
    { month: "Apr", revenue: 50.3 },
    { month: "May", revenue: 55.8 },
    { month: "Jun", revenue: 57.2 },
    { month: "Jul", revenue: 63.4 },
    { month: "Aug", revenue: 69.9 },
    { month: "Sep", revenue: 71.2 },
    { month: "Oct", revenue: 79.4 },
    { month: "Nov", revenue: 84.2 },
  ],
  insight: "Northwind Labs added 60 seats on 12 November. That is most of this month’s growth.",
};

export const customers = {
  label: "2,400 teams use Lumen, including",
  names: ["Northwind", "Tidewater", "Brightpath", "Kestrel Bank", "Orbit Freight"] as const,
};

export const features = {
  eyebrow: "FEATURES",
  title: "Everything your dashboard needs, nothing it doesn’t",
  items: [
    {
      icon: "zap",
      title: "Set up in ten minutes",
      text: "Connect Stripe, Postgres or Segment and the first dashboard builds itself.",
    },
    {
      icon: "sparkles",
      title: "Explains the numbers",
      text: "Lumen writes a one-line reason under every big change.",
    },
    {
      icon: "refresh",
      title: "Live, not nightly",
      text: "Numbers update as events arrive, so standup sees today.",
    },
    {
      icon: "lock",
      title: "Private by default",
      text: "Row-level permissions, SSO and an audit log above Starter.",
    },
    {
      icon: "share",
      title: "Share without screenshots",
      text: "Send a live link that respects what each person can see.",
    },
    {
      icon: "terminal",
      title: "Keyboard first",
      text: "Press ⌘K to jump to any dashboard, metric or teammate.",
    },
  ] as Feature[],
};

export const testimonial = {
  title: "Teams that start from the same numbers",
  quote: {
    quote:
      "We replaced three tools and a spreadsheet. Standup now starts with the same numbers for everyone.",
    name: "Ana Ribeiro",
    role: "VP Engineering, Northwind Labs",
  } as Testimonial,
};

export const pricing = {
  eyebrow: "PRICING",
  title: "Simple pricing that grows with you",
  saving: "Save 20%",
  link: { label: "Compare all features", href: "#compare" } as PageLink,
  plans: [
    {
      name: "Starter",
      monthly: 0,
      yearly: 0,
      unit: "forever",
      note: "For side projects.",
      features: ["3 dashboards", "1 data source", "Community support"],
      action: { label: "Start for free", href: "#start" },
    },
    {
      name: "Pro",
      monthly: 49,
      yearly: 39,
      unit: "per seat / month",
      yearlyNote: "Billed yearly. 14-day free trial.",
      features: ["Unlimited dashboards", "All data sources", "AI insights", "Email support"],
      action: { label: "Start trial", href: "#trial" },
      highlighted: true,
      badge: "Most popular",
    },
    {
      name: "Team",
      monthly: 99,
      yearly: 79,
      unit: "per seat / month",
      note: "SSO, audit log and priority support.",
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

export const callToAction = {
  title: "Your first dashboard is ten minutes away",
  subtitle: "Free for up to 3 dashboards. No credit card.",
  primaryAction: { label: "Start free", href: "#start" } as PageLink,
  secondaryAction: { label: "Talk to sales", href: "#sales" } as PageLink,
};

const links = (...labels: string[]): FooterLink[] =>
  labels.map((label) => ({ label, href: `#${label.toLowerCase().replace(/ /g, "-")}` }));

export const footer = {
  brand: "Lumen",
  tagline: "Product notes, once a month.",
  columns: [
    { title: "Product", links: links("Dashboards", "Insights", "Integrations", "Changelog") },
    { title: "Company", links: links("About", "Careers", "Press") },
    { title: "Resources", links: links("Docs", "Guides", "API", "Status") },
    { title: "Legal", links: links("Privacy", "Terms", "DPA", "Security") },
  ] as FooterColumn[],
  copyright: "© 2026 Lumen Analytics, Inc.",
  status: "All systems normal",
};
