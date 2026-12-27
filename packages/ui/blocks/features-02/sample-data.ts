// Sample content for a fictional product. Replace it with your own, or pass your own as props.
import type { IconName } from "../../src/icon";

export interface Feature {
  icon: IconName;
  title: string;
  text: string;
}

export interface Stat {
  /** The number it counts up to. */
  value: number;
  /** What the number is, such as "teams". */
  label: string;
  /** Text right before the number, such as "$". */
  prefix?: string;
  /** Text right after the number, such as "+" or "%". */
  suffix?: string;
  /** How the number is written, as `Intl.NumberFormat` takes it. Whole numbers by default. */
  format?: Intl.NumberFormatOptions;
}

/** What the block shows when it gets no `features` of its own. */
export const lumen = {
  features: [
    {
      icon: "zap",
      title: "Set up in ten minutes",
      text: "Connect Stripe, Postgres or Segment and your first dashboard builds itself.",
    },
    {
      icon: "lock",
      title: "Private by default",
      text: "Row-level permissions, SSO and an audit log on every plan above Starter.",
    },
    {
      icon: "share",
      title: "Share without screenshots",
      text: "Send a live link. People see what you see, filtered to what they can access.",
    },
  ] as Feature[],
  stats: [
    { value: 2400, suffix: "+", label: "teams" },
    { value: 10, suffix: " min", label: "average setup" },
    {
      value: 99.98,
      suffix: "%",
      label: "uptime, last 12 months",
      format: { minimumFractionDigits: 2 },
    },
    { value: 4.9, suffix: " / 5", label: "on G2", format: { minimumFractionDigits: 1 } },
  ] as Stat[],
};
