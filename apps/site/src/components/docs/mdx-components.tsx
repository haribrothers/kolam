import { hasPhaseShipped, type Phase } from "@internal/config/flags";
import { Button } from "@internal/ui/components/button";
import { CardDescription, CardTitle, Card as KolamCard } from "@internal/ui/components/card";
import type { MDXComponents } from "mdx/types";
import Link from "next/link";
import { type ComponentProps, isValidElement, type ReactNode } from "react";
import { GitHubIcon } from "@/components/site/icons";
import { proseLink } from "@/components/site/styles";
import { phaseContext } from "@/lib/build";
import { nodeText } from "@/lib/node-text";
import { licenceFileUrl } from "@/lib/site-nav";
import { AiDocsFiles, CopyPromptSample } from "./ai-docs";
import { CodeBlock } from "./code-block";
import { Framework } from "./framework-tabs";
import {
  Callout,
  ComponentsFolder,
  FrameworkGuide,
  InitTerminal,
  ManualSetup,
  UseIt,
} from "./install-guide";
import { ThemeSettings } from "./theme-settings";
import { ThemeBlockCode, TokenReference } from "./token-reference";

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

/**
 * A fenced code block: Kolam's code block, coloured by the fence's language. A plain `text`
 * block, such as the licence, is read in full, so it never folds behind "Show more lines".
 */
function Pre({ children }: ComponentProps<"pre">) {
  const fence = isValidElement<{ className?: string }>(children)
    ? children.props.className
    : undefined;
  const language = /language-([\w-]+)/.exec(fence ?? "")?.[1];
  return (
    <CodeBlock
      code={nodeText(children).replace(/\n$/, "")}
      language={language}
      collapseAfter={language === "text" ? false : undefined}
    />
  );
}

/** The components every docs and legal page can use in MDX. */
export const mdxComponents: MDXComponents = {
  a: Anchor,
  pre: Pre,
  Cards,
  Card,
  WhenShipped,
  LicenceFileLink,
  FrameworkGuide,
  Framework,
  InitTerminal,
  ComponentsFolder,
  UseIt,
  ManualSetup,
  Callout,
  TokenReference,
  ThemeSettings,
  ThemeBlockCode,
  AiDocsFiles,
  CopyPromptSample,
};
