import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../../src/accordion";
import { lumen, type Question, type Support } from "./sample-data";

export interface Faq01Props {
  /** The questions with their answers. The first is open; with none, nothing shows. Without the prop the block shows its sample content. */
  items?: Question[];
  /** The heading beside the questions. */
  title?: string;
  /** A sentence under the heading with a link to support in it. */
  support?: Support;
  className?: string;
}

/**
 * Questions that open one at a time, beside a heading and a way to ask something else. Under
 * 1024 px the two columns stack. On its own it shows sample content; give it `items` and it shows
 * only what you pass.
 */
export function Faq01({ className, ...props }: Faq01Props) {
  const { items, title, support } =
    props.items === undefined
      ? { ...lumen, ...props, items: lumen.items }
      : { ...props, items: props.items };
  if (items.length === 0) return null;
  return (
    <section
      data-slot="faq-01"
      className={`bg-background px-4 py-12 text-foreground sm:px-6 lg:py-16 ${className ?? ""}`}
    >
      <div className="mx-auto grid max-w-page gap-x-14 gap-y-8 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div>
          {title ? <h2 className="h2 text-balance">{title}</h2> : null}
          {support ? (
            <p className="mt-3 max-w-md text-pretty text-muted-foreground text-sm leading-relaxed">
              {support.before}{" "}
              <a
                href={support.link.href}
                className="rounded-badge text-accent-text underline underline-offset-4 outline-none hover:no-underline focus-visible:shadow-focus-ring"
              >
                {support.link.label}
              </a>{" "}
              {support.after}
            </p>
          ) : null}
        </div>
        <Accordion type="single" defaultValue={items[0]?.question}>
          {items.map(({ question, answer }) => (
            <AccordionItem key={question} value={question}>
              <AccordionTrigger className="min-h-12 text-base!">{question}</AccordionTrigger>
              <AccordionContent className="max-w-prose pb-4 leading-relaxed">
                {answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
