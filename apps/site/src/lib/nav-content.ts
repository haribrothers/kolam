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
  phone: "+91 00000 20140",
  action: "Book",
};

export const pages = [
  { label: "Rooms", href: "#rooms" },
  { label: "Events", href: "#events" },
  { label: "Walks", href: "#walks" },
  { label: "Journal", href: "#journal" },
];

/** The same pages with a picture each, for the menu whose rows run past. */
export const rows = [
  { ...pages[0], image: photo("room") },
  { ...pages[1], image: photo("aurora") },
  { ...pages[2], image: photo("cliffs") },
  { ...pages[3], image: photo("fern") },
] as { label: string; href: string; image: string }[];

/** The same pages with what is inside each, for the menu whose links are cards. */
export const sections = [
  {
    ...pages[0],
    links: [
      { label: "Shore rooms", href: "#shore-rooms" },
      { label: "Garden rooms", href: "#garden-rooms" },
      { label: "The tree house", href: "#tree-house" },
    ],
  },
  {
    ...pages[1],
    links: [
      { label: "Supper with the cook", href: "#supper" },
      { label: "Full moon music", href: "#music" },
    ],
  },
  {
    ...pages[2],
    links: [
      { label: "Cliff path", href: "#cliff-path" },
      { label: "Spice garden", href: "#spice-garden" },
      { label: "Fishing harbour", href: "#harbour" },
    ],
  },
  { ...pages[3], links: [] },
] as { label: string; href: string; links: { label: string; href: string }[] }[];

/** What the front desk keeps on its bar. */
export const apps = [
  { label: "Arrivals", icon: "calendar", color: "accent", active: true },
  { label: "Messages", icon: "message", color: "chart-2", badge: 3 },
  { label: "Orders", icon: "cart", color: "chart-4" },
  { label: "Photos", icon: "image", color: "chart-3" },
  { label: "Settings", icon: "settings", color: "foreground" },
] as const;

/** What the lens looks into: a photo from the journal, and a page of it for the glass to lie on. */
export const story = {
  image: "tram",
  alt: "A yellow tram climbing a narrow street",
  caption: "Line 28 on its first run of the morning",
  heading: "The potter by the bridge",
  text: "Every pot is thrown by hand, dried in the shade for a week and fired with coconut husk. Look closely and you can see the turner's fingers in the clay.",
  more: "Read the whole story",
  picture: "fern",
  pictureAlt: "Fern leaves in the potter's yard",
};

/** The opening of the house's page, for the pointer to play over. */
export const opening = {
  heading: "Rooms by the shore",
  text: "Six rooms under the banyan, two minutes from the water.",
  action: "Book a room",
  photos: ["shore", "room", "cliffs", "fern", "tram", "aurora"].map(photo),
};

/** The house's seal: two lines that loop round four dots, as a doorstep kolam does. */
export const seal = {
  viewBox: "-50 -50 100 100",
  lines: [
    "M0 -20C12 -32 15 -44 28 -44C38 -44 44 -38 44 -28C44 -15 32 -12 20 0L0 20C-12 32 -15 44 -28 44C-38 44 -44 38 -44 28C-44 15 -32 12 -20 0Z",
    "M0 -20C-12 -32 -15 -44 -28 -44C-38 -44 -44 -38 -44 -28C-44 -15 -32 -12 -20 0L0 20C12 32 15 44 28 44C38 44 44 38 44 28C44 15 32 12 20 0Z",
  ],
  dots: [
    [22, -22],
    [22, 22],
    [-22, 22],
    [-22, -22],
  ],
} as const;

/** What comes out of the dots: a photo from the journal, and the one it can give way to. */
export const print = {
  image: "snow-leopard",
  alt: "A snow leopard looking straight ahead",
  next: "fern",
  nextAlt: "Fern leaves in deep shade",
};

/** A long page to scroll, for the header that gets out of its way. */
export const guide = {
  heading: "A slow week on the shore",
  image: "cliffs",
  alt: "A walker on green cliffs above the sea",
  parts: [
    {
      title: "Arrive by the evening train",
      text: "The six o'clock from the junction runs along the backwaters for an hour. Sit on the left and keep the window down.",
    },
    {
      title: "Walk before breakfast",
      text: "The cliff path is empty until eight. Turn round at the lighthouse, where the tea stall opens with the first boats.",
    },
    {
      title: "Eat where the boats land",
      text: "Whatever came in that morning is on the board by noon. Ask for the fish in green mango, and a second helping of rice.",
    },
    {
      title: "Leave a day for nothing",
      text: "The hammocks under the banyan are first come, first served. Bring a book you have been meaning to finish.",
    },
  ],
};

/** The parts of the house's guest book, as text links. */
export const chapters = [
  { label: "Finding us", href: "#finding-us" },
  { label: "Breakfast", href: "#breakfast" },
  { label: "The tides", href: "#tides" },
  { label: "Walks from here", href: "#walks-from-here" },
  { label: "Leaving", href: "#leaving" },
];
