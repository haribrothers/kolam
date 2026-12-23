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
import { cliMdxComponents } from "./cli/mdx";
import { CodeBlock } from "./code-block";
import { Framework } from "./framework-tabs";
import { GlassSurfaces } from "./glass-surfaces";
import { IconPackChooser } from "./icon-packs";
import {
  Callout,
  ComponentsFolder,
  FrameworkGuide,
  InitTerminal,
  ManualSetup,
  UseIt,
} from "./install-guide";
import { Column, GlassEffects, LookCards, LooksBand, LooksIntro, LookTokens } from "./looks-docs";
import { MotionMoments, MotionSchemes, MotionTokens, OwnPreset, UsePreset } from "./motion-docs";
import { PageChanges } from "./page-changes";
import { PageStyles } from "./page-styles";
import { ThemeSettings } from "./theme-settings";
import { ThemeBlockCode, TokenReference } from "./token-reference";
import { TypeBand, TypeScaleTable } from "./typography-docs";

const cardColumns = {
  2: "@xl:grid-cols-2",
  3: "@xl:grid-cols-2 @3xl:grid-cols-3",
  4: "@xl:grid-cols-2 @4xl:grid-cols-4",
} as const;

/** A grid of cards, such as the Introduction page's next steps. */
function Cards({ columns = 2, children }: { columns?: 2 | 3 | 4; children: ReactNode }) {
  return <div className={`not-prose my-6 grid gap-4 ${cardColumns[columns]}`}>{children}</div>;
}

/**
 * A card: a link when it has `href`, otherwise a note. `command` shows the command the card is
 * about above its title; the text is `description` or the card's content.
 */
function Card({
  title,
  href,
  description,
  command,
  children,
}: {
  title: string;
  href?: string;
  description?: string;
  command?: string;
  children?: ReactNode;
}) {
  const text = description ?? children;
  return (
    <KolamCard href={href}>
      {command ? (
        <code className="mb-2 block w-fit rounded-badge bg-muted px-1.5 py-0.5 font-mono text-foreground text-xs">
          {command}
        </code>
      ) : null}
      <CardTitle>{title}</CardTitle>
      {text ? (
        // MDX wraps a card's content in paragraphs, so the description is a div around them.
        <CardDescription
          render={description ? undefined : <div />}
          className="[&_code]:font-mono [&_code]:text-foreground [&_code]:text-xs"
        >
          {text}
        </CardDescription>
      ) : null}
    </KolamCard>
  );
}

/** Content for a later phase: left out until that phase ships. Never wrap a heading in it. */
function WhenShipped({ phase, children }: { phase: Phase; children: ReactNode }) {
  return hasPhaseShipped(phase, phaseContext) ? children : null;
}

/** Content shown only until a phase ships, such as wording a later phase replaces. */
function UntilShipped({ phase, children }: { phase: Phase; children: ReactNode }) {
  return hasPhaseShipped(phase, phaseContext) ? null : children;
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

/** Fence languages that hold commands to run, shown in the terminal variant. */
const shellLanguages = new Set(["bash", "sh", "shell", "zsh", "console"]);

/**
 * A shell fence as terminal lines: each command gets the `$` prompt (so Copy copies just the
 * commands), while comments, blank lines and lines that already have one stay as they are.
 */
function asTerminal(code: string): string {
  return code
    .split("\n")
    .map((line) => (line.trim() === "" || /^(\$ |# )/.test(line) ? line : `$ ${line}`))
    .join("\n");
}

/**
 * A fenced code block: Kolam's code block, coloured by the fence's language; a shell fence is a
 * terminal. A plain `text` block, such as the licence, is read in full, so it never folds behind
 * "Show more lines".
 */
function Pre({ children }: ComponentProps<"pre">) {
  const fence = isValidElement<{ className?: string }>(children)
    ? children.props.className
    : undefined;
  const language = /language-([\w-]+)/.exec(fence ?? "")?.[1];
  const text = nodeText(children).replace(/\n$/, "");
  const shell = language !== undefined && shellLanguages.has(language);
  const code = shell ? asTerminal(text) : text;
  // A block only a few lines over the fold isn't worth folding.
  const short = code.split("\n").length <= 20;
  return (
    <CodeBlock
      code={code}
      language={language}
      variant={shell ? "terminal" : undefined}
      collapseAfter={language === "text" || short ? false : undefined}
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
  UntilShipped,
  LicenceFileLink,
  FrameworkGuide,
  Framework,
  InitTerminal,
  ComponentsFolder,
  UseIt,
  ManualSetup,
  Callout,
  TokenReference,
  MotionTokens,
  MotionSchemes,
  MotionMoments,
  UsePreset,
  OwnPreset,
  PageChanges,
  PageStyles,
  ThemeSettings,
  GlassSurfaces,
  IconPackChooser,
  LooksIntro,
  LookCards,
  LookTokens,
  Column,
  GlassEffects,
  LooksBand,
  TypeScaleTable,
  TypeBand,
  ThemeBlockCode,
  AiDocsFiles,
  CopyPromptSample,
  ...cliMdxComponents,
};
