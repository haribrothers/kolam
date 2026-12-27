import type { Delivery, OrderTotals } from "../../lib/mitti-store/store-config";

export interface ConfirmedLine {
  id: string;
  name: string;
  /** The price of one, in rupees. */
  price: number;
  quantity: number;
  photo: string;
}

export interface TrackerStep {
  label: string;
  /** When it happened or should, such as "Expected Tue". */
  when: string;
}

/**
 * An order that went through. The checkout's own order fits: add what your server knows, from `id`
 * to `steps`. Days and times are text, written in the shopper's own time zone by your server.
 */
export interface ConfirmedOrder {
  id: string;
  /** The day it was placed, such as "Nov 30, 2026". */
  date: string;
  /** When it was paid, such as "Nov 30, 10:42 AM". */
  paidAt: string;
  /** Where the receipt went. Without it the page says nothing about one. */
  email?: string;
  /** What was paid with, such as a UPI ID or a card's last four digits. */
  paidWith?: string;
  /** The day it arrives, such as "Thu, 3 Dec". */
  arrival: string;
  /** The way to the shopper, in order. */
  steps: TrackerStep[];
  /** The index of the step it is at. As many as there are steps means it has arrived. */
  currentStep: number;
  items: ConfirmedLine[];
  address: {
    name: string;
    /** With the country code, such as "+919840000000". */
    phone: string;
    address: string;
    city: string;
    state: string;
    pin: string;
  };
  delivery: Delivery;
  payment: "upi" | "card" | "cod";
  coupon?: string;
  totals: OrderTotals;
}

export const paymentLabels = {
  upi: "UPI",
  card: "Card",
  cod: "Cash on delivery",
} as const;

/** One point for each full ₹100 paid. */
export const pointsFor = (total: number) => Math.floor(total / 100);

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? "";

/** "+919840000000" as "+91 98400 00000"; any other number as it is. */
export const readablePhone = (phone: string) => phone.replace(/^\+91(\d{5})(\d{5})$/, "+91 $1 $2");
