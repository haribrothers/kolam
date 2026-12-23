import type { Delivery } from "../../lib/mitti-store/store-config";
import type { Address } from "./order";

export interface DeliveryOption {
  id: Delivery;
  label: string;
  /** How long it takes, such as "3–5 days". */
  time: string;
  /** The day it arrives, such as "Thu, 3 Dec". Work it out on your server. */
  date: string;
}

/** The sample's delivery options, with fixed days. */
export const sampleDelivery: DeliveryOption[] = [
  { id: "standard", label: "Standard", time: "3–5 days", date: "Thu, 3 Dec" },
  { id: "express", label: "Express", time: "1–2 days", date: "Tue, 1 Dec" },
];

/** What is in the cart when nothing is stored on the device yet. */
export const sampleCart = [
  { id: "kolam-mug-indigo", quantity: 2 },
  { id: "stoneware-bowl-set-of-4", quantity: 1 },
  { id: "clay-diya-pair", quantity: 1 },
];

/** A filled-in address, for a demo or a test. */
export const sampleAddress: Address = {
  name: "Meera Iyer",
  phone: "+919840000000",
  address: "14, 2nd Cross, Indiranagar",
  city: "Bengaluru",
  state: "Karnataka",
  pin: "560038",
};
