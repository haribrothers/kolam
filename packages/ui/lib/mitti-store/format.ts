const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/** A price in whole rupees: "₹1,200", and "₹1,24,560" for a lakh and over. */
export const rupees = (amount: number) => money.format(amount);
