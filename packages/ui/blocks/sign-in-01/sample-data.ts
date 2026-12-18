// Sample content for a fictional product. Replace it with your own, or pass your own as props.

export interface Quote {
  /** What they said, without quotation marks. */
  text: string;
  /** Who said it, and where they work. */
  by: string;
}

/** What the brand panel says until you pass your own. */
export const lumen = {
  brand: "Lumen",
  quote: {
    text: "The only dashboard our whole company opens every morning.",
    by: "Ana Ribeiro, Northwind Labs",
  } as Quote,
};
