export type ProductCategory = "kitchen" | "textiles" | "decor" | "garden" | "festive";

/** The categories, in the order the shop shows them. */
export const productCategories: { id: ProductCategory; label: string }[] = [
  { id: "kitchen", label: "Kitchen" },
  { id: "textiles", label: "Textiles" },
  { id: "decor", label: "Decor" },
  { id: "garden", label: "Garden" },
  { id: "festive", label: "Festive" },
];

export interface Product {
  /** What the cart and the product's address hold, such as `kolam-mug-indigo`. */
  id: string;
  name: string;
  category: ProductCategory;
  /** In whole rupees, taxes included. */
  price: number;
  /** Out of 5. */
  rating: number;
  /** How many people rated it. */
  reviews: number;
  /** Shows the "New" badge. */
  isNew?: boolean;
  /** The photo's address, and its size in pixels, so the page keeps its room while it loads. */
  photo: string;
  width: number;
  height: number;
  /** When it joined the shop, as `2026-11-24`: "Newest" sorts by it. */
  addedAt: string;
}

const size = { width: 800, height: 597 };

const mug: Product = {
  id: "kolam-mug-indigo",
  name: "Kolam Mug, Indigo",
  category: "kitchen",
  price: 1200,
  rating: 4.8,
  reviews: 214,
  photo: "/images/mitti/01_kolam_mug_indigo.jpg",
  ...size,
  addedAt: "2026-06-12",
};

/** The sample products, most popular first. */
export const products: Product[] = [
  mug,
  {
    id: "terracotta-planter-medium",
    name: "Terracotta Planter, Medium",
    category: "decor",
    price: 1850,
    rating: 4.6,
    reviews: 98,
    photo: "/images/mitti/02_terracotta_planter_medium.jpg",
    ...size,
    addedAt: "2026-08-03",
  },
  {
    id: "block-print-table-runner",
    name: "Block-print Table Runner",
    category: "textiles",
    price: 2400,
    rating: 4.7,
    reviews: 61,
    isNew: true,
    photo: "/images/mitti/03_block_print_table_runner.jpg",
    ...size,
    addedAt: "2026-11-24",
  },
  {
    id: "stoneware-bowl-set-of-4",
    name: "Stoneware Bowl Set of 4",
    category: "kitchen",
    price: 3600,
    rating: 4.9,
    reviews: 132,
    photo: "/images/mitti/04_stoneware_bowl_set_of_4.jpg",
    ...size,
    addedAt: "2026-07-20",
  },
  {
    id: "clay-diya-pair",
    name: "Clay Diya Pair",
    category: "festive",
    price: 1450,
    rating: 4.8,
    reviews: 402,
    photo: "/images/mitti/05_clay_diyas.jpg",
    ...size,
    addedAt: "2026-09-15",
  },
  {
    id: "handwoven-throw-teal",
    name: "Handwoven Throw, Teal",
    category: "textiles",
    price: 1100,
    rating: 4.5,
    reviews: 77,
    photo: "/images/mitti/06_striped_teal_textile.jpg",
    ...size,
    addedAt: "2026-05-28",
  },
  {
    id: "brass-lota-vase",
    name: "Brass Lota Vase",
    category: "festive",
    price: 2950,
    rating: 4.7,
    reviews: 53,
    isNew: true,
    photo: "/images/mitti/07_brass_vase.jpg",
    ...size,
    addedAt: "2026-11-18",
  },
  {
    id: "neem-wood-serving-board",
    name: "Neem Wood Serving Board",
    category: "kitchen",
    price: 1650,
    rating: 4.6,
    reviews: 89,
    photo: "/images/mitti/08_wooden_serving_board.jpg",
    ...size,
    addedAt: "2026-10-02",
  },
];

/**
 * The mug in its other glazes. The shop shows one card for the mug, and its page offers these; each
 * is a product of its own, so the cart and the order name the glaze someone picked. There are no
 * photos of them, so they borrow the indigo one's.
 */
export const mugGlazes: Product[] = ["Mustard", "Terracotta"].map((glaze) => ({
  ...mug,
  id: `kolam-mug-${glaze.toLowerCase()}`,
  name: `Kolam Mug, ${glaze}`,
}));

/** The sample product with this id; undefined when there is none. */
export const productById = (id: string): Product | undefined =>
  [...products, ...mugGlazes].find((product) => product.id === id);
