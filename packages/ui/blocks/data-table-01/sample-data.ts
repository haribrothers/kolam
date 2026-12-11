// Fictional customers for the data table block. Replace them with your own records.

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
  /** Minutes since the customer was last active: the column sorts by this. */
  lastActiveMinutes: number;
  /** How the last activity reads, such as "5 min ago". */
  lastActive: string;
}

type Row = [
  name: string,
  status: CustomerStatus,
  plan: CustomerPlan,
  mrr: number | null,
  seats: number,
  minutes: number,
  lastActive: string,
];

const rows: Row[] = [
  ["Meera Iyer", "Active", "Business", 4810, 64, 5, "5 min ago"],
  ["Priya Nair", "Active", "Business", 3150, 41, 300, "Today"],
  ["Ananya Rao", "Active", "Team", 1240, 18, 120, "2 hours ago"],
  ["Arjun Shah", "Past due", "Team", 620, 9, 4320, "3 days ago"],
  ["Lakshmi Menon", "Active", "Pro", 290, 4, 60, "1 hour ago"],
  ["Ravi Kumar", "Trial", "Pro", null, 3, 1440, "Yesterday"],
  ["Dev Patel", "Cancelled", "Pro", null, 1, 20160, "2 weeks ago"],
  ["Kabir Singh", "Trial", "Team", null, 6, 240, "4 hours ago"],
  ["Nisha Pillai", "Active", "Team", 980, 14, 40, "40 min ago"],
  ["Rohan Desai", "Active", "Team", 735, 11, 180, "3 hours ago"],
  ["Sanjay Verma", "Active", "Pro", 245, 5, 1440, "Yesterday"],
  ["Tara Joseph", "Active", "Pro", 49, 1, 360, "6 hours ago"],
  ["Aditi Kulkarni", "Active", "Pro", 49, 1, 2880, "2 days ago"],
  ["Vikram Bose", "Active", "Pro", 45, 1, 90, "1 hour ago"],
  ["Sneha Menon", "Active", "Pro", 42, 1, 15, "15 min ago"],
  ["Karthik Subramanian", "Active", "Pro", 39, 1, 600, "10 hours ago"],
  ["Divya Krishnan", "Active", "Pro", 39, 1, 4320, "3 days ago"],
  ["Farhan Qureshi", "Active", "Pro", 36, 1, 1440, "Yesterday"],
  ["Ishita Ghosh", "Active", "Pro", 35, 1, 10080, "1 week ago"],
  ["Manoj Pandey", "Active", "Pro", 32, 1, 30, "30 min ago"],
  ["Pooja Shetty", "Active", "Pro", 29, 1, 2880, "2 days ago"],
  ["Rahul Mehta", "Active", "Pro", 29, 1, 480, "8 hours ago"],
  ["Supriya Das", "Active", "Pro", 25, 1, 5760, "4 days ago"],
  ["Zoya Khan", "Active", "Pro", 24, 1, 120, "2 hours ago"],
  ["Gaurav Malhotra", "Active", "Pro", 19, 1, 7200, "5 days ago"],
  ["Neha Chopra", "Active", "Pro", 19, 1, 45, "45 min ago"],
  ["Aryan Kapoor", "Active", "Pro", 12, 1, 8640, "6 days ago"],
  ["Xavier D'Souza", "Active", "Pro", 9, 1, 25, "25 min ago"],
  ["Bhavna Joshi", "Trial", "Business", null, 25, 10, "10 min ago"],
  ["Chetan Rao", "Trial", "Team", null, 8, 2880, "2 days ago"],
  ["Deepa Nambiar", "Trial", "Pro", null, 2, 720, "12 hours ago"],
  ["Esha Bhatt", "Trial", "Pro", null, 1, 4320, "3 days ago"],
  ["Ira Shankar", "Trial", "Team", null, 5, 20, "20 min ago"],
  ["Jaya Raman", "Past due", "Business", 210, 12, 10080, "1 week ago"],
  ["Kiran Bhat", "Past due", "Team", 180, 7, 2880, "2 days ago"],
  ["Leela Thomas", "Past due", "Team", 150, 6, 20160, "2 weeks ago"],
  ["Mohan Pillai", "Past due", "Pro", 120, 3, 5760, "4 days ago"],
  ["Nandini Iyengar", "Past due", "Pro", 98, 2, 1440, "Yesterday"],
  ["Om Bhatia", "Past due", "Pro", 80, 2, 40320, "4 weeks ago"],
  ["Padma Srinivasan", "Past due", "Pro", 60, 1, 7200, "5 days ago"],
  ["Qasim Ali", "Past due", "Pro", 49, 1, 14400, "10 days ago"],
  ["Rekha Sharma", "Cancelled", "Team", null, 10, 43200, "1 month ago"],
  ["Sameer Joshi", "Cancelled", "Pro", null, 2, 30240, "3 weeks ago"],
  ["Tanvi Sinha", "Cancelled", "Business", null, 30, 86400, "2 months ago"],
  ["Uday Nair", "Cancelled", "Pro", null, 1, 20160, "2 weeks ago"],
  ["Varsha Menon", "Cancelled", "Team", null, 4, 40320, "4 weeks ago"],
  ["Yash Gupta", "Cancelled", "Pro", null, 1, 129600, "3 months ago"],
  ["Anil Kumar", "Cancelled", "Pro", null, 2, 10080, "1 week ago"],
];

/** 48 customers: 24 Active, 7 Trial, 9 Past due and 8 Cancelled. */
export const customers: Customer[] = rows.map(
  ([name, status, plan, mrr, seats, lastActiveMinutes, lastActive], index) => ({
    id: `cus_${String(index + 1).padStart(3, "0")}`,
    name,
    email: `${(name.split(" ")[0] as string).toLowerCase()}@example.com`,
    status,
    plan,
    mrr,
    seats,
    lastActiveMinutes,
    lastActive,
  }),
);

/** The customers picked when the block first shows: Arjun Shah and Ravi Kumar. */
export const sampleSelection: string[] = customers
  .filter((customer) => customer.name === "Arjun Shah" || customer.name === "Ravi Kumar")
  .map((customer) => customer.id);
