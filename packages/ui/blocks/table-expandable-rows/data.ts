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
  },
  {
    id: "cus_hannah",
    name: "Hannah Becker",
    email: "hannah@nordwerk.de",
    status: "Active",
    plan: "Business",
    mrr: 3600,
    seats: 48,
  },
  {
    id: "cus_aisha",
    name: "Aisha Khan",
    email: "aisha@crescent.ae",
    status: "Past due",
    plan: "Business",
    mrr: 2400,
    seats: 32,
  },
  {
    id: "cus_arjun",
    name: "Arjun Shah",
    email: "arjun@ledgerly.io",
    status: "Active",
    plan: "Team",
    mrr: 1920,
    seats: 24,
  },
  {
    id: "cus_priya",
    name: "Priya Nair",
    email: "priya@tidepool.in",
    status: "Active",
    plan: "Team",
    mrr: 1280,
    seats: 16,
  },
  {
    id: "cus_sofia",
    name: "Sofia Rossi",
    email: "sofia@pastaio.it",
    status: "Trial",
    plan: "Team",
    mrr: null,
    seats: 12,
  },
  {
    id: "cus_lucas",
    name: "Lucas Martin",
    email: "lucas@atelier.fr",
    status: "Active",
    plan: "Team",
    mrr: 980,
    seats: 14,
  },
  {
    id: "cus_ravi",
    name: "Ravi Kumar",
    email: "ravi@mitti.in",
    status: "Trial",
    plan: "Pro",
    mrr: null,
    seats: 3,
  },
  {
    id: "cus_kenji",
    name: "Kenji Watanabe",
    email: "kenji@hikari.jp",
    status: "Cancelled",
    plan: "Pro",
    mrr: null,
    seats: 3,
  },
  {
    id: "cus_ananya",
    name: "Ananya Rao",
    email: "ananya@vidya.in",
    status: "Active",
    plan: "Pro",
    mrr: 290,
    seats: 4,
  },
  {
    id: "cus_emma",
    name: "Emma Wilson",
    email: "emma@northwind.co.uk",
    status: "Active",
    plan: "Pro",
    mrr: 245,
    seats: 5,
  },
  {
    id: "cus_kabir",
    name: "Kabir Singh",
    email: "kabir@kaam.in",
    status: "Past due",
    plan: "Pro",
    mrr: 180,
    seats: 3,
  },
  {
    id: "cus_lakshmi",
    name: "Lakshmi Menon",
    email: "lakshmi@thali.in",
    status: "Active",
    plan: "Team",
    mrr: 735,
    seats: 11,
  },
  {
    id: "cus_diego",
    name: "Diego Fernández",
    email: "diego@lumen.mx",
    status: "Active",
    plan: "Business",
    mrr: 2150,
    seats: 30,
  },
  {
    id: "cus_nisha",
    name: "Nisha Pillai",
    email: "nisha@raga.in",
    status: "Active",
    plan: "Team",
    mrr: 620,
    seats: 9,
  },
  {
    id: "cus_oliver",
    name: "Oliver Brown",
    email: "oliver@acme.com",
    status: "Cancelled",
    plan: "Team",
    mrr: null,
    seats: 8,
  },
  {
    id: "cus_tara",
    name: "Tara Joseph",
    email: "tara@kathai.in",
    status: "Active",
    plan: "Pro",
    mrr: 49,
    seats: 1,
  },
  {
    id: "cus_amara",
    name: "Amara Okafor",
    email: "amara@griha.ng",
    status: "Active",
    plan: "Pro",
    mrr: 98,
    seats: 2,
  },
  {
    id: "cus_dev",
    name: "Dev Patel",
    email: "dev@paisa.in",
    status: "Trial",
    plan: "Pro",
    mrr: null,
    seats: 2,
  },
  {
    id: "cus_mei",
    name: "Mei Chen",
    email: "mei@prana.sg",
    status: "Active",
    plan: "Business",
    mrr: 1890,
    seats: 26,
  },
  {
    id: "cus_rohan",
    name: "Rohan Desai",
    email: "rohan@kaam.in",
    status: "Past due",
    plan: "Team",
    mrr: 540,
    seats: 8,
  },
  {
    id: "cus_fatima",
    name: "Fatima Zahra",
    email: "fatima@acme.ma",
    status: "Active",
    plan: "Pro",
    mrr: 147,
    seats: 3,
  },
  {
    id: "cus_vikram",
    name: "Vikram Bose",
    email: "vikram@lumen.in",
    status: "Active",
    plan: "Pro",
    mrr: 45,
    seats: 1,
  },
  {
    id: "cus_chloe",
    name: "Chloe Dubois",
    email: "chloe@atelier.fr",
    status: "Active",
    plan: "Team",
    mrr: 860,
    seats: 12,
  },
];

export interface Invoice {
  number: string;
  date: string;
  amount: number;
  status: "Paid" | "Due";
}

export interface Contact {
  name: string;
  role: string;
}

export interface Usage {
  label: string;
  used: number;
  limit: number;
  /** How the numbers read, such as "1.2M / 2M". */
  reads: string;
}

export interface CustomerDetail {
  invoices: Invoice[];
  contacts: Contact[];
  usage: Usage[];
}

const contactsByPlan: Record<CustomerPlan, Contact[]> = {
  Business: [
    { name: "Kavya Subramanian", role: "Billing" },
    { name: "Rahul Mehta", role: "Admin" },
  ],
  Team: [{ name: "Fatima Zahra", role: "Admin" }],
  Pro: [{ name: "Leo Schmidt", role: "Owner" }],
};

/** A customer's recent invoices, contacts and usage this month, made up from their plan and seats. */
export function detailFor(customer: Customer): CustomerDetail {
  const amount = customer.mrr ?? 0;
  const invoices: Invoice[] =
    amount > 0
      ? [
          {
            number: "INV-2026-0612",
            date: "1 Jun",
            amount,
            status: customer.status === "Past due" ? "Due" : "Paid",
          },
          { number: "INV-2026-0511", date: "1 May", amount, status: "Paid" },
          {
            number: "INV-2026-0410",
            date: "1 Apr",
            amount: Math.round(amount * 0.9),
            status: "Paid",
          },
        ]
      : [];
  const used = Math.max(1, Math.round(customer.seats * 0.9));
  return {
    invoices,
    contacts: contactsByPlan[customer.plan],
    usage: [
      { label: "Seats", used, limit: customer.seats, reads: `${used} / ${customer.seats}` },
      { label: "API calls", used: 60, limit: 100, reads: "1.2M / 2M" },
    ],
  };
}
