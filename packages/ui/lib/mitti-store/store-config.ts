import { productById } from "./products";

/** The shop's rules. They are samples: change them here, and every page follows. */
export const storeConfig = {
  /** Each coupon's share off the subtotal: FIRST10 takes 10% off. */
  coupons: { FIRST10: 0.1 } as Record<string, number>,
  /** The tax already inside every price. */
  gstRate: 0.12,
  /** From this amount on, after any discount, standard delivery costs nothing. */
  freeShippingFrom: 2000,
  /** What each kind of delivery costs, in rupees. */
  shipping: { standard: 99, express: 250 },
};

export type Delivery = "standard" | "express";

export interface OrderLine {
  id: string;
  quantity: number;
  /** The price of one, in rupees. Left out, it is the sample product's own. */
  price?: number;
}

export interface OrderTotals {
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  /** The tax inside the total. */
  gst: number;
}

/** The coupon someone typed, as the shop writes it ("first10 " is FIRST10); undefined if unknown. */
export function findCoupon(code: string): string | undefined {
  const written = code.trim().toUpperCase();
  return Object.keys(storeConfig.coupons).find((coupon) => coupon === written);
}

/** What an order costs, each amount in whole rupees. An empty order costs nothing to send. */
export function totals(
  items: readonly OrderLine[],
  { coupon, delivery = "standard" }: { coupon?: string; delivery?: Delivery } = {},
): OrderTotals {
  const subtotal = items.reduce(
    (sum, { id, quantity, price }) => sum + (price ?? productById(id)?.price ?? 0) * quantity,
    0,
  );
  const known = coupon ? findCoupon(coupon) : undefined;
  const discount = known ? Math.round(subtotal * (storeConfig.coupons[known] ?? 0)) : 0;
  const goods = subtotal - discount;
  const free =
    items.length === 0 || (delivery === "standard" && goods >= storeConfig.freeShippingFrom);
  const shipping = free ? 0 : storeConfig.shipping[delivery];
  const total = goods + shipping;
  const gst = Math.round((total * storeConfig.gstRate) / (1 + storeConfig.gstRate));
  return { subtotal, discount, shipping, total, gst };
}
