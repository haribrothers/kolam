import { photo } from "./card-content.ts";

/**
 * What the carousels, galleries and scroll effects hold on the site: small made-up products that
 * read like real ones. The playgrounds, the gallery's scenes and the copied code all use the same
 * words and pictures.
 */

/** A year of walks, for the ring. */
export const walks = [
  { src: photo("mountains"), alt: "Mountains at dawn", caption: "Spiti, first light" },
  { src: photo("tram"), alt: "A tram on a hill street", caption: "The 28 uphill" },
  { src: photo("fern"), alt: "A fern unfurling in a forest", caption: "Silent Valley" },
  { src: photo("shore"), alt: "Waves on a black sand beach", caption: "Tarkarli at noon" },
  { src: photo("building"), alt: "A curved building by a pool", caption: "The pool house" },
  { src: photo("snow-leopard"), alt: "A snow leopard on rocks", caption: "Hemis, day four" },
  { src: photo("cliffs"), alt: "A walker on sea cliffs", caption: "Varkala on foot" },
  { src: photo("aurora"), alt: "A cabin under the aurora", caption: "The last night" },
] as const;

/** The same year with the days at home, for the galleries that show more pictures at once. */
export const album = [
  ...walks.slice(0, 3),
  { src: photo("room"), alt: "A living room with a sofa", caption: "Home between trains" },
  ...walks.slice(3, 7),
  { src: photo("portrait"), alt: "A smiling designer", caption: "Anjali, who drew the maps" },
  ...walks.slice(7),
] as const;

/** This month's records at a small shop, for the cover rail. */
export const records = [
  { src: photo("fern"), alt: "A fern unfurling in a forest", caption: "Green Room, Tara Bose" },
  { src: photo("cliffs"), alt: "A walker on sea cliffs", caption: "Edge of June, The Laterites" },
  { src: photo("tram"), alt: "A tram on a hill street", caption: "Last Tram Home, Neel & Co." },
  { src: photo("aurora"), alt: "A cabin under the aurora", caption: "Slow Monsoon, Devika Rao" },
  {
    src: photo("building"),
    alt: "A curved building by a pool",
    caption: "Poolside, Blue Verandah",
  },
  { src: photo("mountains"), alt: "Mountains at dawn", caption: "First Light, Ira Sen Trio" },
  { src: photo("shore"), alt: "Waves on a black sand beach", caption: "Low Tide, Fort Kochi Four" },
  { src: photo("room"), alt: "A living room with a sofa", caption: "At Home, Vol. 2, Anand Pai" },
] as const;

/** Places to stay, for the depth rail. */
export const stays = [
  { src: photo("aurora"), alt: "A cabin under the aurora", caption: "Pine cabin, ₹4,200 a night" },
  {
    src: photo("building"),
    alt: "A curved building by a pool",
    caption: "Pool house, ₹9,800 a night",
  },
  { src: photo("cliffs"), alt: "A walker on sea cliffs", caption: "Cliff cottage, ₹3,600 a night" },
  {
    src: photo("tram"),
    alt: "A tram on a hill street",
    caption: "Rooms over the tram, ₹2,900 a night",
  },
  {
    src: photo("shore"),
    alt: "Waves on a black sand beach",
    caption: "Beach huts, ₹2,400 a night",
  },
  { src: photo("mountains"), alt: "Mountains at dawn", caption: "Base camp, ₹1,800 a night" },
  {
    src: photo("fern"),
    alt: "A fern unfurling in a forest",
    caption: "Forest lodge, ₹3,100 a night",
  },
] as const;

/** The made-up tools a product works with, for the orbit. */
export const tools = [
  { id: "saffron-cafe", label: "Saffron Café" },
  { id: "monsoon", label: "Monsoon" },
  { id: "banyan", label: "Banyan" },
  { id: "kite-mail", label: "Kite Mail" },
  { id: "peacock-pay", label: "Peacock Pay" },
  { id: "lotus-studio", label: "Lotus Studio" },
  { id: "indigo-labs", label: "Indigo Labs" },
  { id: "tala-calendar", label: "Tala Calendar" },
] as const;

/** Photos from the road, each a link to its story, for the wall. */
export const photos = [
  { src: photo("mountains"), alt: "Mountains at dawn", href: "#spiti" },
  { src: photo("tram"), alt: "A tram on a hill street", href: "#hill-tram" },
  { src: photo("fern"), alt: "A fern unfurling in a forest", href: "#silent-valley" },
  { src: photo("shore"), alt: "Waves on a black sand beach", href: "#tarkarli" },
  { src: photo("building"), alt: "A curved building by a pool", href: "#pool-house" },
  { src: photo("snow-leopard"), alt: "A snow leopard on rocks", href: "#hemis" },
  { src: photo("cliffs"), alt: "A walker on sea cliffs", href: "#varkala" },
  { src: photo("aurora"), alt: "A cabin under the aurora", href: "#pine-cabin" },
  { src: photo("room"), alt: "A living room with a sofa", href: "#teak-house" },
  { src: photo("portrait"), alt: "A smiling designer", href: "#anjali" },
] as const;

/** Houses to stay in, for the row that expands. */
export const houses = [
  {
    src: photo("aurora"),
    alt: "A cabin under the aurora",
    title: "Pine cabin",
    text: "Two rooms and a stove, an hour past the last road.",
    href: "#pine-cabin",
    action: "See the cabin",
  },
  {
    src: photo("building"),
    alt: "A curved building by a pool",
    title: "Pool house",
    text: "Long curves, deep shade and water on three sides.",
    href: "#pool-house",
    action: "See the house",
  },
  {
    src: photo("room"),
    alt: "A living room with a sofa",
    title: "Teak house",
    text: "A garden room that opens to the rain.",
    href: "#teak-house",
    action: "See the rooms",
  },
  {
    src: photo("cliffs"),
    alt: "A walker on sea cliffs",
    title: "Cliff cottage",
    text: "The path to the beach starts at the door.",
    href: "#cliff-cottage",
    action: "See the cottage",
  },
  {
    src: photo("fern"),
    alt: "A fern unfurling in a forest",
    title: "Forest lodge",
    text: "Four tents under the canopy, open until June.",
    href: "#forest-lodge",
    action: "See the tents",
  },
] as const;

/** Prints for sale, for the grid; the shop's filter goes by their kind. */
export const prints = [
  {
    src: photo("shore"),
    alt: "Waves on a black sand beach",
    aspect: 0.75,
    title: "Tarkarli, low tide",
    text: "A3 on cotton paper, ₹2,400",
    kind: "Coast",
  },
  {
    src: photo("mountains"),
    alt: "Mountains at dawn",
    aspect: 1.5,
    title: "Spiti, first light",
    text: "A2 on matte paper, ₹3,200",
    kind: "Hills",
  },
  {
    src: photo("tram"),
    alt: "A tram on a hill street",
    aspect: 0.8,
    title: "The 28 uphill",
    text: "A3 on cotton paper, ₹2,400",
    kind: "City",
  },
  {
    src: photo("cliffs"),
    alt: "A walker on sea cliffs",
    aspect: 0.7,
    title: "Varkala on foot",
    text: "A2 on matte paper, ₹3,200",
    kind: "Coast",
  },
  {
    src: photo("building"),
    alt: "A curved building by a pool",
    aspect: 1.25,
    title: "The pool house",
    text: "A4 on matte paper, ₹1,600",
    kind: "City",
  },
  {
    src: photo("fern"),
    alt: "A fern unfurling in a forest",
    aspect: 1,
    title: "Silent Valley",
    text: "A4 on cotton paper, ₹1,800",
    kind: "Hills",
  },
  {
    src: photo("aurora"),
    alt: "A cabin under the aurora",
    aspect: 1.35,
    title: "The last night",
    text: "A2 on matte paper, ₹3,200",
    kind: "Hills",
  },
  {
    src: photo("room"),
    alt: "A living room with a sofa",
    aspect: 0.85,
    title: "Teak house, noon",
    text: "A4 on matte paper, ₹1,600",
    kind: "City",
  },
  {
    src: photo("snow-leopard"),
    alt: "A snow leopard on rocks",
    aspect: 1.2,
    title: "Hemis, day four",
    text: "A3 on cotton paper, ₹2,400",
    kind: "Hills",
  },
] as const;

/** A long read, for the line that shows how far someone has read. */
export const essay = {
  over: "From the workshop",
  title: "Four thousand knots",
  parts: [
    {
      title: "The lane",
      text: "Before a single row is woven, two people walk the length of the lane with the warp between them, combing it flat. They start at five, while the stones are cool and nobody needs to pass.",
    },
    {
      title: "The starch",
      text: "The threads are sized with rice starch, brushed until they shine, and left to dry before the sun is high. Too little and they fray in the loom. Too much and the cloth stands up by itself.",
    },
    {
      title: "The knots",
      text: "Then each one is tied to the end of the last cloth: four thousand small knots, so that the new warp follows the old one through the reed. Two sisters do it in a morning, and talk the whole time.",
    },
    {
      title: "The first throw",
      text: "Only after that does the weaver sit down, press the first treadle and throw the shuttle across. The first hand-width is never sold. It goes to whoever tied the knots.",
    },
    {
      title: "The border",
      text: "Temple steps run up both edges, three to a finger. They are counted, not measured, and a miscount in the first metre is still there in the sixth.",
    },
  ],
} as const;

/** How a stay works, for the steps beside a pinned picture. */
export const staySteps = [
  {
    title: "Pick a house",
    text: "Forty of them, all lived in, from the coast to the high passes.",
    src: photo("building"),
    alt: "A curved building by a pool",
  },
  {
    title: "Meet the people",
    text: "Whoever looks after it writes back the same day, usually with a question about breakfast.",
    src: photo("portrait"),
    alt: "A woman at a cafe table",
  },
  {
    title: "Turn up",
    text: "Someone is at the gate, and the kettle is already on.",
    src: photo("room"),
    alt: "A living room with a sofa",
  },
  {
    title: "Stay longer",
    text: "A fifth night costs nothing. Most people find a reason.",
    src: photo("shore"),
    alt: "Waves on a black sand beach",
  },
] as const;

/** A year of walks told in panels, for the row that moves sideways. */
export const journeys = [
  {
    src: photo("cliffs"),
    alt: "A walker on sea cliffs",
    title: "January, Varkala",
    text: "Cliffs on the left hand, all the way south.",
  },
  {
    src: photo("fern"),
    alt: "A fern unfurling in a forest",
    title: "April, Silent Valley",
    text: "Four days under one canopy.",
  },
  {
    src: photo("mountains"),
    alt: "Mountains at dawn",
    title: "June, Spiti",
    text: "First light, and nobody else awake.",
  },
  {
    src: photo("shore"),
    alt: "Waves on a black sand beach",
    title: "September, Tarkarli",
    text: "Black sand and a borrowed boat.",
  },
  {
    src: photo("aurora"),
    alt: "A cabin under the aurora",
    title: "December, the last night",
    text: "The stove went out at three. We stayed up.",
  },
] as const;

/** A week of bookings, for the screen that stands up. */
export const bookings = [
  { house: "Pine cabin", guest: "Tara Bose", nights: 3, total: "₹12,600", state: "Arrives today" },
  { house: "Teak house", guest: "Neel Rao", nights: 2, total: "₹9,400", state: "Paid" },
  { house: "Cliff cottage", guest: "Ira Sen", nights: 5, total: "₹18,000", state: "Paid" },
] as const;
