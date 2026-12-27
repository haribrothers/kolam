import type { CartItem } from "../../lib/mitti-store/cart";
import type { ProductCategory } from "../../lib/mitti-store/products";

export interface StorefrontBanner {
  eyebrow?: string;
  title: string;
  text?: string;
  /** The button, and the category it picks. */
  action: { label: string; category: ProductCategory };
}

export const festiveEdit: StorefrontBanner = {
  eyebrow: "Festive edit",
  title: "Light up the season, by hand",
  text: "Brass, clay and block print from 40 makers across India.",
  action: { label: "Shop the edit", category: "festive" },
};

/** A cart to show the shop with: four things for ₹7,450. */
export const sampleCart: CartItem[] = [
  { id: "kolam-mug-indigo", quantity: 2 },
  { id: "stoneware-bowl-set-of-4", quantity: 1 },
  { id: "clay-diya-pair", quantity: 1 },
];

export const sampleSaved = ["clay-diya-pair"];
