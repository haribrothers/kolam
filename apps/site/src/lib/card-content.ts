/**
 * What the card effects hold on the site: small made-up products that read like real ones. The
 * playgrounds, the gallery's scenes and the copied code all use the same words.
 */

/** A photo from the site's sample images. */
export const photo = (name: string) => `/samples/images/${name}.webp`;

export const lounge = {
  image: "room",
  alt: "A living room with a sofa",
  badge: "New this week",
  title: "Teak lounge set",
  text: "Three seats and a side table, oiled by hand.",
  price: "₹48,500",
  action: "Add to cart",
};

export const pass = {
  name: "Anjali Rao",
  role: "Design engineer",
  handle: "@anjali",
  status: "Available",
  badge: "Kolam Summit",
  number: "KS 0417",
  portrait: photo("portrait"),
  art: photo("aurora"),
  action: "Contact Anjali",
};

export const trek = {
  image: "mountains",
  alt: "Mountains at dawn",
  title: "Valley of Flowers",
  text: "Six days on foot, from ₹18,400.",
  backTitle: "Day by day",
  days: [
    "Drive from Rishikesh to Joshimath",
    "Walk to Ghangaria along the river",
    "Two days among the flowers",
    "Climb to the lake at Hemkund",
  ],
  link: "See the dates",
};

/** Letters from customers, for the deck. */
export const letters = [
  {
    quote: "We cleared a month of invoices in one afternoon.",
    name: "Meera Nair",
    role: "Owner, Lotus Textiles",
  },
  {
    quote: "The first tool my father didn't ask me to explain.",
    name: "Arjun Pillai",
    role: "Pillai & Sons Hardware",
  },
  {
    quote: "Stock, orders and dues on one page. I sleep better.",
    name: "Kavya Iyer",
    role: "Buyer, Marigold Foods",
  },
  {
    quote: "Setting up three shops took less time than lunch.",
    name: "Rohan Das",
    role: "Founder, Banyan Books",
  },
  {
    quote: "Support answered before my tea went cold.",
    name: "Lakshmi Menon",
    role: "Partner, Teak & Loom",
  },
] as const;

/** Journeys, for the shuffle. */
export const journeys = [
  {
    image: "shore",
    alt: "Waves on a black sand beach",
    title: "Konkan by the slow train",
    text: "Five nights, sea on one side all the way.",
    tag: "₹12,900",
  },
  {
    image: "mountains",
    alt: "Mountains at dawn",
    title: "First light over Spiti",
    text: "Eight days among monasteries and snow.",
    tag: "₹31,400",
  },
  {
    image: "tram",
    alt: "A tram on a hill street",
    title: "Hill towns by tram",
    text: "Three days of trams, tea and old books.",
    tag: "₹7,600",
  },
  {
    image: "cliffs",
    alt: "A walker on sea cliffs",
    title: "Varkala on foot",
    text: "Two days along the cliff path.",
    tag: "₹5,200",
  },
] as const;

export const plan = {
  name: "Studio",
  badge: "Most chosen",
  text: "For shops with more than one counter.",
  price: "₹2,400",
  per: "a month",
  points: [
    "Five counters and one shared stock list",
    "Bills in Tamil, Hindi and English",
    "Dues reminders by message",
  ],
  action: "Start 30 days free",
};

/** Workshops, each with its own small drawing. */
export const crafts = [
  { id: "kolam", title: "Draw at the door", text: "A new pattern each morning, dot by dot." },
  { id: "lamp", title: "Light the evening", text: "Brass lamps from Kumbakonam, filled and lit." },
  { id: "loom", title: "Weave your own", text: "Two hours at a pit loom in Kanchipuram." },
] as const;

/** Photo plates, for the grid. */
export const plates = [
  {
    image: "fern",
    alt: "A fern unfurling in a forest",
    title: "Silent Valley",
    text: "Kerala, June",
  },
  {
    image: "shore",
    alt: "Waves on a black sand beach",
    title: "Tarkarli",
    text: "Konkan, December",
  },
  {
    image: "snow-leopard",
    alt: "A snow leopard on rocks",
    title: "Hemis",
    text: "Ladakh, February",
  },
  {
    image: "building",
    alt: "A curved building by a pool",
    title: "Still water",
    text: "Chandigarh, March",
  },
  { image: "cliffs", alt: "A walker on sea cliffs", title: "Varkala", text: "Kerala, October" },
  { image: "mountains", alt: "Mountains at dawn", title: "Kaza", text: "Spiti, September" },
] as const;

/** Places to stay or see, for the captions. */
export const places = [
  {
    image: "building",
    alt: "A curved building by a pool",
    title: "The Banyan Exchange",
    text: "Nine floors of studios round a still pool.",
    link: "See the studios",
  },
  {
    image: "room",
    alt: "A living room with a sofa",
    title: "House on Lake Road",
    text: "Three rooms round a courtyard in Kochi.",
    link: "See the house",
  },
] as const;

/** Homestays that open into a dialog. */
export const homestays = [
  {
    image: "shore",
    alt: "Waves on a black sand beach",
    title: "Casuarina House",
    place: "Tarkarli · from ₹3,200 a night",
    about:
      "Four rooms behind the trees, two minutes from the water. Sunil cooks what the boats bring in; tell him by noon if you would rather have it without fish.",
    facts: [
      "Breakfast and dinner",
      "Snorkelling from October to May",
      "No lift; two rooms downstairs",
    ],
  },
  {
    image: "mountains",
    alt: "Mountains at dawn",
    title: "Apple Loft",
    place: "Kalpa · from ₹2,600 a night",
    about:
      "The top floor of a wooden house among apple trees, with the Kinner Kailash across the valley. The road is steep, so pack light.",
    facts: ["Heated beds", "Apples in September", "Taxi from Reckong Peo, 30 minutes"],
  },
] as const;

export const tea = {
  image: "fern",
  alt: "A fern unfurling in a forest",
  title: "First flush, 250 g",
  text: "Picked in March above Munnar.",
  offer: "−20%",
  code: "with TEA20",
};

export const sticker = { image: "/samples/stickers/mango.svg", alt: "Ratnagiri Alphonso mango" };

/** What is in the folder. */
export const papers = [
  { id: "plan", title: "Floor plan, second draft", text: "Kitchen moved to the east wall." },
  { id: "quote", title: "Quote from Teak & Loom", text: "₹3,84,000 with fitting." },
  { id: "tiles", title: "Tile samples", text: "Athangudi, indigo and brick red." },
  { id: "permit", title: "Balcony permit", text: "Valid to 31 March." },
  { id: "photos", title: "Photos before work", text: "Eleven, taken on Sunday." },
] as const;
