import type { Metadata, Viewport } from "next";
import { HomePage } from "../../shared/home-page";
import { StoreShell } from "../components/store-shell";

export const metadata: Metadata = {
  title: "Mitti · Handmade for the home",
  description: "Mugs, textiles, lamps and planters from small workshops across India.",
};

// The phone's cart and tab bars sit above the home indicator.
export const viewport: Viewport = { viewportFit: "cover" };

export default function Page() {
  return (
    <StoreShell>
      <HomePage />
    </StoreShell>
  );
}
