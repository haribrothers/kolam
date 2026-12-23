"use client";

import { CallToAction } from "./call-to-action";
import { Features } from "./features";
import { Hero } from "./hero";
import { LogoRow } from "./logo-row";
import { Pricing } from "./pricing";
import { ProductShot } from "./product-shot";
import { useSectionLinks } from "./section-links";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { Testimonial } from "./testimonial";

/** The whole page. Each section is a file of its own: delete its line and its file to drop it. */
export function LandingPage() {
  const followSectionLink = useSectionLinks();
  return (
    // biome-ignore lint/a11y: the clicks are the links' own, and Enter on a link is one
    <div
      data-slot="landing-page"
      onClick={followSectionLink}
      // A heading that takes the focus from a link is a place to read on from, not a control.
      className="min-h-dvh bg-background text-foreground [&_:is(h1,h2)]:outline-none"
    >
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed! focus:start-4 focus:top-3 focus:z-(--z-modal) focus:rounded-control focus:bg-background focus:px-3 focus:py-2 focus:text-foreground focus:text-sm focus:shadow-focus-ring focus:outline-none"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="content" tabIndex={-1} className="scroll-mt-16 outline-none">
        <Hero />
        <ProductShot />
        <LogoRow />
        <Features />
        <Testimonial />
        <Pricing />
        <CallToAction />
      </main>
      <SiteFooter />
    </div>
  );
}
