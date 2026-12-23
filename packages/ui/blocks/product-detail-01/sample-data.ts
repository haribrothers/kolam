import { productById } from "../../lib/mitti-store/products";

export interface ProductPhoto {
  /** What it shows, on its badge and thumbnail, such as "Front". */
  label: string;
  src: string;
  /** A small copy for the rail. */
  thumbnail: string;
}

export interface ProductGlaze {
  id: string;
  name: string;
  /** Its colour: a CSS colour, best a token of the theme. */
  color: string;
  /**
   * The product of this glaze, when it is one of its own. Without it the cart gets the page's
   * product, whichever glaze is picked, as a cart keeps only products and quantities.
   */
  productId?: string;
}

export interface ProductSection {
  id: string;
  title: string;
  text: string;
}

export interface ProductDetails {
  /** The id the cart keeps. */
  id: string;
  name: string;
  /** In whole rupees, taxes included. */
  price: number;
  /** Out of 5. */
  rating: number;
  reviews: number;
  description: string;
  /** The shelf it is on, after "Shop". The last one is where the page is. */
  path: { label: string; category?: string }[];
  /** The first is the main one. They are square. */
  photos: ProductPhoto[];
  glazes: ProductGlaze[];
  /** The first is open as the page loads. */
  sections: ProductSection[];
}

const photo = (label: string, file: string): ProductPhoto => ({
  label,
  src: `/images/mitti/mug/${file}.jpg`,
  thumbnail: `/images/mitti/mug/${file}_t.jpg`,
});

const mug = productById("kolam-mug-indigo");

export const sampleProduct: ProductDetails = {
  id: "kolam-mug-indigo",
  name: mug?.name ?? "Kolam Mug, Indigo",
  price: mug?.price ?? 1200,
  rating: mug?.rating ?? 4.8,
  reviews: mug?.reviews ?? 214,
  description:
    "Wheel-thrown in Khurja and hand-painted with a five-dot kolam. Holds 320 ml. Microwave and dishwasher safe.",
  path: [{ label: "Kitchen", category: "kitchen" }, { label: "Mugs" }],
  photos: [
    photo("Front", "01_kolam_mug_indigo_front"),
    photo("Three-quarter", "02_kolam_mug_indigo_three_quarter"),
    photo("Overhead", "03_kolam_mug_indigo_overhead"),
    photo("Detail", "04_kolam_mug_indigo_detail"),
  ],
  glazes: [
    { id: "indigo", name: "Indigo", color: "var(--k-indigo-500)" },
    {
      id: "mustard",
      name: "Mustard",
      color: "var(--k-turmeric-500)",
      productId: "kolam-mug-mustard",
    },
    {
      id: "terracotta",
      name: "Terracotta",
      color: "var(--k-vermilion-600)",
      productId: "kolam-mug-terracotta",
    },
  ],
  sections: [
    {
      id: "size",
      title: "Size and care",
      text: "9 cm tall, 8 cm wide, 320 ml. Microwave and dishwasher safe. Avoid sudden temperature changes.",
    },
    {
      id: "makers",
      title: "Made by",
      text: "A family workshop in Khurja, Uttar Pradesh. Each mug is thrown, painted and glazed by hand, so no two are quite the same.",
    },
    {
      id: "shipping",
      title: "Shipping and returns",
      text: "Free standard shipping on orders over ₹2,000. Send it back unused within 7 days for a full refund.",
    },
  ],
};
