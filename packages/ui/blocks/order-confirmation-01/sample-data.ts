import { productById } from "../../lib/mitti-store/products";
import { totals } from "../../lib/mitti-store/store-config";
import type { ConfirmedLine, ConfirmedOrder } from "./order";

const line = (id: string, quantity: number): ConfirmedLine[] => {
  const product = productById(id);
  if (!product) return [];
  const { name, price, photo } = product;
  return [{ id, name, price, photo, quantity }];
};

const items = [
  ...line("kolam-mug-indigo", 2),
  ...line("stoneware-bowl-set-of-4", 1),
  ...line("clay-diya-pair", 1),
];

/** A paid order with fixed days, so it reads the same whenever it is shown. */
export const sampleOrder: ConfirmedOrder = {
  id: "MTI-20481",
  date: "Nov 30, 2026",
  paidAt: "Nov 30, 10:42 AM",
  email: "meera@kolam.dev",
  paidWith: "meera@okbank",
  arrival: "Thu, 3 Dec",
  steps: [
    { label: "Order placed", when: "Today, 10:42 AM" },
    { label: "Packed", when: "By tomorrow" },
    { label: "Shipped", when: "Expected Tue" },
    { label: "Delivered", when: "Thu, 3 Dec" },
  ],
  currentStep: 1,
  items,
  address: {
    name: "Meera Iyer",
    phone: "+919840000000",
    address: "14, 2nd Cross, Indiranagar",
    city: "Bengaluru",
    state: "Karnataka",
    pin: "560038",
  },
  delivery: "standard",
  payment: "upi",
  coupon: "FIRST10",
  totals: totals(items, { coupon: "FIRST10", delivery: "standard" }),
};
