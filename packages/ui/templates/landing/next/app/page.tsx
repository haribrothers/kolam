import type { Metadata } from "next";
import { LandingPage } from "../../shared/landing-page";
import { pageMeta } from "../../shared/page-meta";

export const metadata: Metadata = pageMeta;

export default function Page() {
  return <LandingPage />;
}
