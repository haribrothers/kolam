/**
 * What the navigation and pointer effects hold on the site: small made-up places that read like
 * real ones. The playgrounds, the gallery's scenes and the copied code all use the same words.
 */

/** A photo from the site's sample images. */
export const photo = (name: string) => `/samples/images/${name}.webp`;

/** The house whose header the navigation effects move. */
export const house = {
  name: "Banyan House",
  line: "Rooms by the shore, open all year",
  image: "shore",
  alt: "Waves on a black sand beach",
  place: "Varkala, Kerala",
  action: "Book",
};

export const pages = [
  { label: "Rooms", href: "#rooms" },
  { label: "Events", href: "#events" },
  { label: "Walks", href: "#walks" },
  { label: "Journal", href: "#journal" },
];
