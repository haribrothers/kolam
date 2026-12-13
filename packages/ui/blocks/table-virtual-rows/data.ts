// 10,000 fictional customers, made up from a fixed pattern so every load is the same.

export type CustomerStatus = "Active" | "Trial" | "Past due" | "Cancelled";
export type CustomerPlan = "Pro" | "Team" | "Business";

export interface Customer {
  id: string;
  name: string;
  email: string;
  status: CustomerStatus;
  plan: CustomerPlan;
  /** Monthly recurring revenue in US dollars; none for Trial and Cancelled customers. */
  mrr: number | null;
  seats: number;
}

const firstNames = [
  "Meera",
  "Hannah",
  "Arjun",
  "Sofia",
  "Priya",
  "Kenji",
  "Ananya",
  "Lucas",
  "Aisha",
  "Diego",
];
const lastNames = [
  "Iyer",
  "Becker",
  "Shah",
  "Rossi",
  "Nair",
  "Watanabe",
  "Rao",
  "Martin",
  "Khan",
  "Fernández",
];
const statuses: CustomerStatus[] = ["Active", "Active", "Active", "Trial", "Past due", "Cancelled"];
const plans: CustomerPlan[] = ["Pro", "Team", "Business"];

export const customers: Customer[] = Array.from({ length: 10_000 }, (_, index) => {
  const first = firstNames[index % firstNames.length] as string;
  const last = lastNames[Math.floor(index / firstNames.length) % lastNames.length] as string;
  const status = statuses[index % statuses.length] as CustomerStatus;
  const plan = plans[index % plans.length] as CustomerPlan;
  const seats = 1 + ((index * 7) % 60);
  const paying = status === "Active" || status === "Past due";
  return {
    id: `cus_${String(index + 1).padStart(5, "0")}`,
    name: `${first} ${last}`,
    email: `${first.toLowerCase()}.${last.toLowerCase()}${index + 1}@example.com`,
    status,
    plan,
    mrr: paying ? seats * (plan === "Business" ? 75 : plan === "Team" ? 49 : 29) : null,
    seats,
  };
});
