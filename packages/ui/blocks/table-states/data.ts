// Fictional customers for this example (Indian and global names). Replace them with your own records.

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
  /** How the last activity reads, such as "5 min ago". */
  lastActive: string;
}

export const customers: Customer[] = [
  {
    id: "cus_meera",
    name: "Meera Iyer",
    email: "meera@asterlabs.in",
    status: "Active",
    plan: "Business",
    mrr: 4810,
    seats: 64,
    lastActive: "2 min ago",
  },
  {
    id: "cus_hannah",
    name: "Hannah Becker",
    email: "hannah@nordwerk.de",
    status: "Active",
    plan: "Business",
    mrr: 3600,
    seats: 48,
    lastActive: "1 h ago",
  },
  {
    id: "cus_aisha",
    name: "Aisha Khan",
    email: "aisha@crescent.ae",
    status: "Past due",
    plan: "Business",
    mrr: 2400,
    seats: 32,
    lastActive: "Yesterday",
  },
  {
    id: "cus_arjun",
    name: "Arjun Shah",
    email: "arjun@ledgerly.io",
    status: "Active",
    plan: "Team",
    mrr: 1920,
    seats: 24,
    lastActive: "5 min ago",
  },
  {
    id: "cus_priya",
    name: "Priya Nair",
    email: "priya@tidepool.in",
    status: "Active",
    plan: "Team",
    mrr: 1280,
    seats: 16,
    lastActive: "3 h ago",
  },
  {
    id: "cus_sofia",
    name: "Sofia Rossi",
    email: "sofia@pastaio.it",
    status: "Trial",
    plan: "Team",
    mrr: null,
    seats: 12,
    lastActive: "Today",
  },
  {
    id: "cus_lucas",
    name: "Lucas Martin",
    email: "lucas@atelier.fr",
    status: "Active",
    plan: "Team",
    mrr: 980,
    seats: 14,
    lastActive: "40 min ago",
  },
  {
    id: "cus_ravi",
    name: "Ravi Kumar",
    email: "ravi@mitti.in",
    status: "Trial",
    plan: "Pro",
    mrr: null,
    seats: 3,
    lastActive: "Yesterday",
  },
];
