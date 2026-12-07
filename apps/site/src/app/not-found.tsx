import type { Metadata } from "next";
import { NotFound } from "@/components/site/not-found";
import { SiteShell } from "@/components/site/site-shell";
import { phaseContext } from "@/lib/build";
import { popularLinks } from "@/lib/site-nav";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFoundPage() {
  return (
    <SiteShell>
      <NotFound popular={popularLinks(phaseContext)} />
    </SiteShell>
  );
}
