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
