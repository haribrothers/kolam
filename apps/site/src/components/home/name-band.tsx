import { nameBand } from "./content";
import { KolamDrawing } from "./hero-canvas";
import { MotionScope } from "./motion";
import { eyebrow, section, sectionLead, sectionTitle, wrap } from "./styles";

/**
 * The name band under the hero: the kolam drawing, then why the kit is called Kolam, in three
 * facts. The drawing is the only kolam on the page. It is decorative, so assistive technology
 * skips it; the heading, lead and facts are read as text. On a phone the drawing sits above the
 * text, cropped to the kolam.
 */
export function NameBand() {
  return (
    <section aria-labelledby="name-title" className={section}>
      <div
        className={`${wrap} grid items-center gap-8 md:grid-cols-[22.5rem_minmax(0,1fr)] md:gap-12 xl:grid-cols-[27.5rem_minmax(0,1fr)] xl:gap-20`}
      >
        <MotionScope data-slot="name-drawing" aria-hidden="true">
          <KolamDrawing compact={false} className="max-md:hidden" />
          <KolamDrawing compact className="md:hidden" />
        </MotionScope>
        <div>
          <p className={eyebrow}>{nameBand.eyebrow}</p>
          <h2 id="name-title" className={sectionTitle}>
            {nameBand.title}
          </h2>
          <p className={sectionLead}>{nameBand.lead}</p>
          <dl
            data-slot="name-facts"
            className="mt-8 grid gap-4 border-border border-t pt-7 md:mt-10 md:grid-cols-3 md:gap-6"
          >
            {nameBand.facts.map((fact) => (
              <div key={fact.term}>
                <dt className="font-medium font-mono text-accent-text text-sm leading-[1.3]">
                  {fact.term}
                </dt>
                <dd className="mt-2 text-[0.9375rem] text-muted-foreground leading-[1.45]">
                  {fact.detail}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
