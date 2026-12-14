// Fictional plan prices in India. Replace them with your own records.

export type PlanStatus = "Live" | "Draft";

export interface PlanPrice {
  id: string;
  name: string;
  /** Rupees a month. */
  monthly: number;
  /** Rupees a year. */
  yearly: number;
  seats: number;
  status: PlanStatus;
  /** Who changed it last, and when. */
  edited: string;
}

export const planPrices: PlanPrice[] = [
  { id: "free", name: "Free", monthly: 0, yearly: 0, seats: 1, status: "Live", edited: "Locked" },
  {
    id: "pro",
    name: "Pro",
    monthly: 1499,
    yearly: 14990,
    seats: 5,
    status: "Live",
    edited: "Anjali, 2 Jun",
  },
  {
    id: "team",
    name: "Team",
    monthly: 4999,
    yearly: 49990,
    seats: 20,
    status: "Live",
    edited: "Anjali, 2 Jun",
  },
  {
    id: "business",
    name: "Business",
    monthly: 12999,
    yearly: 129990,
    seats: 100,
    status: "Draft",
    edited: "Hannah, 3 Jun",
  },
];
