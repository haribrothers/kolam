import { Badge } from "@internal/ui/components/badge";
import type { FontPairing } from "@kolamui/tokens";
import type { CSSProperties } from "react";
import {
  fontWeights,
  type Picks,
  type Role,
  roleNames,
  roles,
  roleVariables,
  type Sample,
  scriptFont,
  type TypeFont,
} from "@/lib/type-page";
import { sampleText, scriptLines } from "@/lib/type-samples";

/** The class that sets a role's font on the stage. */
export const roleFont: Record<Role, string> = {
  heading: "font-(family-name:--font-heading)",
  body: "font-sans",
  code: "font-mono",
};

/** A display face with one weight reads at its own weight, never a faked bold. */
export const headingStyle = (font: TypeFont): CSSProperties | undefined =>
  font.weights?.length === 1 ? { fontWeight: font.weights[0] } : undefined;

const glyphs: Record<Role, string> = { heading: "Aa Gg Rr", body: "Aa Gg ₹49", code: "0O 1lI {}" };

/** The scripts a role's badges list: Latin, Devanagari and Tamil by name, the rest as "+n". */
function ScriptBadges({ font }: { font: TypeFont }) {
  const named = font.scripts.filter((script) => ["Latin", "Devanagari", "Tamil"].includes(script));
  const others = font.scripts.length - named.length;
  return (
    <>
      {named.map((script) => (
        <Badge key={script} variant="outline" size="sm">
          {script}
        </Badge>
      ))}
      {others > 0 ? (
        <Badge variant="outline" size="sm">
          +{others}
          <span className="sr-only"> more scripts</span>
        </Badge>
      ) : null}
    </>
  );
}

/**
 * The specimen card: the pairing's name, a headline in the heading font, one column per role and
 * the three script lines with the font that renders each.
 */
export function Specimen({
  picks,
  pairing,
  sample,
  fonts,
}: {
  picks: Picks;
  pairing: FontPairing | undefined;
  sample: Sample;
  fonts: readonly TypeFont[];
}) {
  const text = sampleText[sample];
  return (
    <section
      aria-label="Specimen"
      data-testid="type-specimen"
      className="flex flex-col gap-5 rounded-card border border-border bg-surface p-5 sm:p-10"
    >
      <p className="flex flex-wrap items-center gap-2.5 text-sm">
        <Badge variant="secondary">{pairing ? pairing.name : "Your pairing"}</Badge>
        <span className="text-muted-foreground">
          {pairing ? pairing.blurb : "Not one of the named pairings."}
        </span>
      </p>
      <h2
        lang={sample}
        data-tight=""
        className={`max-w-220 text-balance font-semibold text-4xl leading-[1.05] tracking-[-0.03em] sm:text-[3.5rem] ${roleFont.heading}`}
        style={headingStyle(picks.heading)}
      >
        {text.headline}
      </h2>
      <p lang={sample} className="max-w-170 text-lg text-muted-foreground leading-relaxed">
        {text.lead}
      </p>
      <div className="mt-2 grid border-border border-t sm:grid-cols-3">
        {roles.map((role) => {
          const font = picks[role];
          return (
            <div
              key={role}
              data-role={role}
              className="flex min-w-0 flex-col gap-2 border-border pt-5 sm:pe-5 sm:not-first:border-s sm:not-first:ps-5 max-sm:not-first:mt-5 max-sm:not-first:border-t"
            >
              <p className="flex flex-wrap justify-between gap-2 font-semibold text-muted-foreground text-xs uppercase tracking-wide">
                {roleNames[role]}
                <code className="font-mono font-normal normal-case tracking-normal">
                  {roleVariables[role]}
                </code>
              </p>
              <p className={`font-semibold text-xl ${roleFont[role]}`}>{font.family}</p>
              <p
                aria-hidden="true"
                className={`text-4xl ${roleFont[role]} ${role === "heading" ? "font-semibold" : ""}`}
                style={role === "heading" ? headingStyle(font) : undefined}
              >
                {glyphs[role]}
              </p>
              <code className="break-all font-mono text-muted-foreground text-xs">
                {font.package}
              </code>
              <p className="flex flex-wrap items-center gap-1 text-muted-foreground text-xs">
                <ScriptBadges font={font} />
                <span>· {font.source === "google" ? "Google Fonts" : fontWeights(font)}</span>
              </p>
            </div>
          );
        })}
      </div>
      <dl className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-4 border-border border-t sm:grid-cols-[6rem_minmax(0,1fr)_auto]">
        {scriptLines.map((line) => {
          const renders = scriptFont(picks.body, line.script, fonts);
          return (
            <div
              key={line.lang}
              data-script={line.script}
              className="col-span-full grid grid-cols-subgrid items-center gap-y-1 border-border border-b border-dashed py-3 last:border-b-0"
            >
              <dt className="text-muted-foreground text-xs leading-normal" lang={line.lang}>
                {line.label}
              </dt>
              <dd lang={line.lang} className="text-lg leading-normal">
                {line.text}
              </dd>
              <dd className="flex items-center gap-1.5 text-muted-foreground text-xs max-sm:col-start-2">
                <span data-testid="script-font">{renders.family}</span>
                {renders.fallback ? (
                  <Badge variant="outline" size="sm">
                    fallback
                  </Badge>
                ) : null}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
