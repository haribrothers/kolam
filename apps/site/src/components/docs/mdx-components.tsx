import { hasPhaseShipped, type Phase } from "@internal/config/flags";
import { Button } from "@internal/ui/components/button";
import { CardDescription, CardTitle, Card as KolamCard } from "@internal/ui/components/card";
import type { MDXComponents } from "mdx/types";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { GitHubIcon } from "@/components/site/icons";
import { proseLink } from "@/components/site/styles";
import { phaseContext } from "@/lib/build";
import { licenceFileUrl } from "@/lib/site-nav";

/** A grid of linked cards, such as the Introduction page's next steps. */
function Cards({ children }: { children: ReactNode }) {
  return <div className="not-prose my-6 grid gap-4 sm:grid-cols-2">{children}</div>;
}

function Card({ title, href, description }: { title: string; href: string; description?: string }) {
  return (
    <KolamCard href={href}>
      <CardTitle>{title}</CardTitle>
      {description ? <CardDescription>{description}</CardDescription> : null}
    </KolamCard>
  );
}

/** Content for a later phase: left out until that phase ships. Never wrap a heading in it. */
function WhenShipped({ phase, children }: { phase: Phase; children: ReactNode }) {
  return hasPhaseShipped(phase, phaseContext) ? children : null;
}

function LicenceFileLink() {
  return (
    <p className="not-prose">
      <Button variant="outline" render={<a href={licenceFileUrl} />} startIcon={<GitHubIcon />}>
        View the LICENSE file on GitHub
      </Button>
    </p>
  );
}

function Anchor({ href = "", children, ...props }: ComponentProps<"a">) {
  if (href.startsWith("/")) {
    return (
      <Link href={href} className={proseLink} {...props}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} className={proseLink} {...props}>
      {children}
    </a>
  );
}

/** Code blocks scroll sideways on narrow screens, so they take keyboard focus. */
function Pre(props: ComponentProps<"pre">) {
  // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region must be reachable by keyboard.
  return <pre tabIndex={0} {...props} />;
}

/** The components every docs and legal page can use in MDX. */
export const mdxComponents: MDXComponents = {
  a: Anchor,
  pre: Pre,
  Cards,
  Card,
  WhenShipped,
  LicenceFileLink,
};
