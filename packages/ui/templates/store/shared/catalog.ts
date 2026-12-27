import {
  type ProductDetails,
  type ProductSection,
  sampleProduct,
} from "../../../blocks/product-detail-01/sample-data";
import {
  mugGlazes,
  productById,
  productCategories,
  products,
} from "../../../lib/mitti-store/products";

const shipping: ProductSection = {
  id: "shipping",
  title: "Shipping and returns",
  text: "Free standard shipping on orders over ₹2,000. Send it back unused within 7 days for a full refund.",
};

/** What each product's page says beyond its card. */
const stories: Record<
  string,
  { shelf: string; description: string; care: string; makers: string }
> = {
  "terracotta-planter-medium": {
    shelf: "Planters",
    description:
      "Coiled by hand from river clay and fired in a wood kiln. It breathes, so roots stay cool through an Indian summer.",
    care: "22 cm tall, 24 cm wide, with a drainage hole. A pale bloom on the outside is the clay breathing. Wipe it off, or let it stay.",
    makers:
      "Potters in Molela, Rajasthan, who dig, clean and rest the clay for a month before it is shaped.",
  },
  "block-print-table-runner": {
    shelf: "Table linen",
    description:
      "Handloom cotton printed one block at a time with plant dyes. The small shifts between repeats are the printer’s hand.",
    care: "180 by 35 cm, cotton. Wash cold with like colours and dry in the shade. The first wash may run a little.",
    makers: "A printing family in Bagru, Rajasthan, using teak blocks their grandparents carved.",
  },
  "stoneware-bowl-set-of-4": {
    shelf: "Bowls",
    description:
      "Four everyday bowls in a speckled glaze, deep enough for dal and wide enough for a salad. They stack.",
    care: "15 cm wide, 600 ml each. Microwave and dishwasher safe. The bare ring on the foot can mark soft wood.",
    makers: "A studio of six in Puducherry, firing twice a month.",
  },
  "clay-diya-pair": {
    shelf: "Lamps",
    description:
      "Two wide-lipped lamps that hold enough oil for an evening. Light them on the step, or float petals round them.",
    care: "9 cm wide. Soak in water for an hour before the first use so the clay drinks less oil. Never leave a flame alone.",
    makers: "Potters in Kumbharwada, Mumbai, who make them from August to Diwali.",
  },
  "handwoven-throw-teal": {
    shelf: "Throws",
    description:
      "A soft striped throw woven on a pit loom, light enough for a fan and warm enough for the hills.",
    care: "150 by 125 cm, cotton and wool. Hand wash cold, dry flat. Steam it, or press it under a cloth.",
    makers: "Weavers in Kullu, Himachal Pradesh. One throw is two days at the loom.",
  },
  "brass-lota-vase": {
    shelf: "Vases",
    description:
      "The water pot of every grandmother’s kitchen, spun a little taller to hold stems. It will darken into its own colour.",
    care: "20 cm tall, brass. Holds water. Rub with tamarind or lemon and salt to bring the shine back.",
    makers: "Metalsmiths in Moradabad, Uttar Pradesh, who beat, turn and polish each one.",
  },
  "neem-wood-serving-board": {
    shelf: "Boards",
    description:
      "One piece of neem, sanded smooth and oiled. Rotis, cheese or a small forest of chillies.",
    care: "38 by 20 cm. Wash by hand and dry it standing. A little coconut oil once a month keeps it from cracking.",
    makers: "Carpenters in Saharanpur, Uttar Pradesh, working with trees felled by storms.",
  },
};

/** A product's page, by the id in its address; undefined when the shop has none with that id. */
export function productDetails(id: string): ProductDetails | undefined {
  // The mug has one page for all of its glazes.
  if (id === sampleProduct.id || mugGlazes.some((glaze) => glaze.id === id)) return sampleProduct;
  const product = productById(id);
  const story = stories[id];
  if (!product || !story) return undefined;
  const { name, price, rating, reviews, category, photo } = product;
  const shelf = productCategories.find((entry) => entry.id === category)?.label ?? "Shop";
  return {
    id,
    name,
    price,
    rating,
    reviews,
    description: story.description,
    path: [{ label: shelf, category }, { label: story.shelf }],
    photos: [{ label: "Front", src: photo, thumbnail: photo }],
    glazes: [],
    sections: [
      { id: "size", title: "Size and care", text: story.care },
      { id: "makers", title: "Made by", text: story.makers },
      shipping,
    ],
  };
}

/** The ids of every product with a page. */
export const productIds = products.map(({ id }) => id);
