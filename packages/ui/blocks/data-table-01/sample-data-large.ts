import type { Customer, CustomerPlan, CustomerStatus } from "./sample-data";

const firstNames = ["Meera", "Arjun", "Priya", "Ravi", "Ananya", "Kabir", "Lakshmi", "Dev"];
const lastNames = ["Iyer", "Shah", "Nair", "Kumar", "Rao", "Singh", "Menon", "Patel"];
const statuses: CustomerStatus[] = ["Active", "Active", "Active", "Trial", "Past due", "Cancelled"];
const plans: CustomerPlan[] = ["Pro", "Team", "Business"];

/**
 * 10,000 fictional customers for trying the block with `virtualize`: the same fields as the
 * sample, made up from a fixed pattern so every load is the same.
 */
export const largeCustomers: Customer[] = Array.from({ length: 10_000 }, (_, index) => {
  const first = firstNames[index % firstNames.length] as string;
  const last = lastNames[Math.floor(index / firstNames.length) % lastNames.length] as string;
  const status = statuses[index % statuses.length] as CustomerStatus;
  const plan = plans[index % plans.length] as CustomerPlan;
  const seats = 1 + ((index * 7) % 60);
  const paying = status === "Active" || status === "Past due";
  const minutes = 5 + ((index * 37) % 20_000);
  return {
    id: `cus_${String(index + 1).padStart(5, "0")}`,
    name: `${first} ${last}`,
    email: `${first.toLowerCase()}.${last.toLowerCase()}${index + 1}@example.com`,
    status,
    plan,
    mrr: paying ? seats * (plan === "Business" ? 75 : plan === "Team" ? 49 : 29) : null,
    seats,
    lastActiveMinutes: minutes,
    lastActive: minutes < 60 ? `${minutes} min ago` : `${Math.round(minutes / 60)} hours ago`,
  };
});
