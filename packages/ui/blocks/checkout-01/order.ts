import type { Delivery, OrderTotals } from "../../lib/mitti-store/store-config";

export interface Address {
  name: string;
  /** With the country code, such as "+919840000000". */
  phone: string;
  address: string;
  city: string;
  state: string;
  pin: string;
}

export type PaymentId = "upi" | "card" | "cod";

export interface OrderLine {
  id: string;
  name: string;
  /** The price of one, in rupees. */
  price: number;
  quantity: number;
  photo: string;
}

/** What `onPay` gets. It holds no card data: the checkout never reads any. */
export interface CheckoutOrder {
  items: OrderLine[];
  address: Address;
  delivery: Delivery;
  payment: PaymentId;
  /** The coupon taken off, if there is one. */
  coupon?: string;
  /** Whole rupees. */
  totals: OrderTotals;
}

export type AddressErrors = Partial<Record<keyof Address, string>>;

/** The fields in the order they are filled in, so focus goes to the first that needs a fix. */
export const addressFields = ["name", "phone", "address", "city", "state", "pin"] as const;

export const emptyAddress: Address = {
  name: "",
  phone: "",
  address: "",
  city: "",
  state: "Karnataka",
  pin: "",
};

/** What is missing or wrong, each said as what to do about it. Empty when the address is fine. */
export function checkAddress(address: Address): AddressErrors {
  const errors: AddressErrors = {};
  if (!address.name.trim()) errors.name = "Enter your full name.";
  const digits = address.phone.replace(/^\+91/, "");
  if (!digits) errors.phone = "Enter your phone number.";
  else if (!/^\d{10}$/.test(digits)) errors.phone = "Enter a 10-digit phone number.";
  if (!address.address.trim()) errors.address = "Enter your house number and street.";
  if (!address.city.trim()) errors.city = "Enter your city.";
  if (!address.state) errors.state = "Choose your state.";
  if (!/^\d{6}$/.test(address.pin)) errors.pin = "Enter a 6-digit PIN code.";
  return errors;
}

/** The states and union territories, as an address writes them. */
export const states = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];
