import { Button } from "@internal/ui/components/button";
import { focusRing } from "@internal/ui/system/control";
import { tokens } from "@kolamui/tokens";
import Link from "next/link";
import type { ReactNode } from "react";
import { lookCards, lookTokensData } from "@/lib/looks-docs";
import { looksPageUrl } from "@/lib/looks-page";
import { CodeBlock } from "./code-block";
import { LookPreview } from "./look-preview";
import { LookTokensSwitch } from "./look-tokens";

const accentLink = `w-fit rounded-xs font-medium text-accent-text text-sm underline-offset-4 hover:underline ${focusRing}`;

/** The command that sets a look and the way to the Looks page, under the lead. */
export function LooksIntro() {
  return (
    <div className="not-prose my-6 flex flex-wrap items-center gap-3">
      <CodeBlock
        code="$ npx kolamui theme set look=glass"
        variant="terminal"
        className="min-w-0 flex-1 sm:max-w-md"
      />
      <Button variant="outline" render={<Link href={looksPageUrl} />}>
        Open the Looks page <span aria-hidden="true">→</span>
      </Button>
    </div>
  );
}

/**
 * The five looks as cards, each with a preview in that look, what it suits and its suggestions,
 * and "Try <look>" opening the Looks page on it; then a card for comparing them all.
 */
export function LookCards() {
  return (
    <div className="not-prose my-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
      {lookCards(tokens).map((card) => (
        <article
          key={card.id}
          data-look-card={card.id}
          className="relative flex flex-col overflow-hidden rounded-card border border-border bg-surface"
        >
          <LookPreview look={card.id} />
          <div className="flex flex-1 flex-col gap-2 p-4">
            <h3 className="flex items-center gap-2">
              <span className="font-semibold text-base text-foreground">{card.name}</span>
              <code className="font-mono text-muted-foreground text-xs">look={card.id}</code>
            </h3>
            <p className="text-foreground text-sm leading-normal">{card.summary}</p>
            <p className="text-muted-foreground text-xs leading-normal">
              <b className="font-semibold text-foreground">Suits</b> {card.suits}
            </p>
            <ul aria-label="Suggests" className="flex flex-wrap gap-1.5">
              {card.chips.map((chip) => (
                <li
                  key={chip}
                  className="inline-flex h-5.5 items-center rounded-full bg-muted px-2 text-foreground text-xs"
                >
                  {chip}
                </li>
              ))}
            </ul>
            {/* The whole card opens the Looks page; the link names where it goes. */}
            <Link
              href={card.href}
              className={`mt-auto ${accentLink} after:absolute after:inset-0 after:content-['']`}
            >
              Try {card.name} →
            </Link>
          </div>
        </article>
      ))}
      <div className="flex flex-col justify-center gap-2.5 rounded-card border border-border border-dashed bg-muted/40 p-5">
        <span className="font-semibold text-base text-foreground">Compare them on one screen</span>
        <p className="text-muted-foreground text-sm leading-normal">
          The Looks page shows the same app in every look, mode and background, with popups, effects
          and their tokens.
        </p>
        <Link href={looksPageUrl} className={accentLink}>
          Open the Looks page →
        </Link>
      </div>
    </div>
  );
}

/** "Tokens each look sets": a look switch and the tokens it sets, generated from the look data. */
export function LookTokens() {
  return <LookTokensSwitch looks={lookTokensData(tokens)} />;
}

/** One column of <Columns> holding several blocks, one above the other. */
export function Column({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-3.5 [&>*]:my-0!">{children}</div>;
}

const effects = [
  {
    title: "Liquid refraction",
    text: (
      <>
        The backdrop bends near the edges of dialogs, popups, <code>data-chrome</code> and{" "}
        <code>data-float</code> layers, like the rim of a lens. Needs a Chromium browser; Safari and
        Firefox keep frosted glass.
      </>
    ),
    code: "npx kolamui add liquid-glass\n--glass-refraction: 48;  --glass-liquid-blur: 3px;",
    href: "/effects/liquid-glass",
    link: "Liquid glass effect →",
    picture:
      "radial-gradient(at 20% 30%, var(--chart-1) 0, transparent 55%), radial-gradient(at 80% 70%, var(--chart-3) 0, transparent 55%), repeating-linear-gradient(90deg, var(--background) 0 10px, var(--muted) 10px 20px)",
  },
  {
    title: "Moving highlight",
    text: (
      <>
        A soft white light follows the pointer over glass layers and cards. With reduced motion it
        stays still at the top-left edge.
      </>
    ),
    code: "npx kolamui add specular\n--specular-intensity: 20%;  --specular-size: 180px;",
    href: "/effects/specular",
    link: "Specular effect →",
    picture:
      "radial-gradient(at 15% 20%, color-mix(in oklab, var(--chart-1) 45%, transparent) 0, transparent 50%), radial-gradient(at 85% 80%, color-mix(in oklab, var(--chart-2) 40%, transparent) 0, transparent 55%), var(--background)",
  },
];

/** "Liquid and the moving highlight": the two glass effects, each with its tokens and its page. */
export function GlassEffects() {
  return (
    <div className="not-prose my-6 grid gap-3.5 md:grid-cols-2">
      {effects.map((effect) => (
        <article
          key={effect.title}
          data-glass-effect={effect.href}
          className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-4.5"
        >
          <div
            aria-hidden="true"
            className="relative h-30 overflow-hidden rounded-md"
            style={{ background: effect.picture }}
          >
            <div className="absolute inset-x-10 inset-y-4.5 rounded-xl border border-foreground/10 bg-surface/50 shadow-md backdrop-blur-md" />
          </div>
          <h3 className="font-semibold text-base text-foreground">{effect.title}</h3>
          <p className="text-muted-foreground text-sm leading-normal [&_code]:font-mono [&_code]:text-foreground [&_code]:text-xs">
            {effect.text}
          </p>
          <CodeBlock code={effect.code} language="text" collapseAfter={false} />
          <Link href={effect.href} className={accentLink}>
            {effect.link}
          </Link>
        </article>
      ))}
    </div>
  );
}

/** The closing band: every look on one screen, on the Looks page. */
export function LooksBand() {
  return (
    <section
      aria-label="See every look on one screen"
      className="not-prose my-8 flex flex-wrap items-center gap-4 rounded-card border border-border bg-muted/40 p-6"
    >
      <div className="flex min-w-70 flex-1 flex-col gap-1.5">
        <span className="font-semibold text-foreground text-lg">See every look on one screen</span>
        <span className="text-muted-foreground text-sm leading-normal">
          Switch looks, modes and backgrounds, open popups, and tune Glass with sliders. Copy the
          CSS when it looks right.
        </span>
      </div>
      <Button render={<Link href={looksPageUrl} />}>
        Open the Looks page <span aria-hidden="true">→</span>
      </Button>
    </section>
  );
}
