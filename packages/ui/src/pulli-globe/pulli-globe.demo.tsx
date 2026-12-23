import { PulliGlobe } from ".";

const cities = [
  { id: "kochi", lat: 9.9, lng: 76.3, label: "Kochi", note: "Workshop" },
  { id: "lisbon", lat: 38.7, lng: -9.1, label: "Lisbon", note: "214 orders" },
  { id: "nairobi", lat: -1.3, lng: 36.8, label: "Nairobi", note: "96 orders" },
  { id: "osaka", lat: 34.7, lng: 135.5, label: "Osaka", note: "178 orders" },
  { id: "perth", lat: -31.9, lng: 115.9, label: "Perth", note: "63 orders" },
  { id: "london", lat: 51.5, lng: -0.1, label: "London", note: "341 orders" },
];
const orders = ["lisbon", "nairobi", "osaka", "perth", "london"].map((to) => ({
  from: "kochi",
  to,
}));

export function PulliGlobeDemo() {
  return <PulliGlobe points={cities} arcs={orders} label="Where our customers are" />;
}
