import { Avatar } from "../../src/avatar";
import { Card } from "../../src/card";
import { Icon } from "../../src/icon";
import { lumen, type Testimonial } from "./sample-data";

export interface Testimonials01Props {
  /** The quotes, each on a card. Without them the block shows its sample content. */
  testimonials?: Testimonial[];
  /** Customer names, in a row under the cards. */
  logos?: string[];
  /** The line before the customer names. */
  logosLabel?: string;
  className?: string;
}

const columns = (count: number) =>
  count === 1
    ? "mx-auto max-w-2xl"
    : count === 2 || count === 4
      ? "lg:grid-cols-2"
      : "lg:grid-cols-3";

/**
 * Quotes from customers on cards, each with its stars, over a row of customer names. Under
 * 1024 px the cards stack and the names wrap. On its own it shows sample content; give it
 * `testimonials` and it shows only what you pass.
 */
export function Testimonials01({ className, ...props }: Testimonials01Props) {
  const { testimonials, logos, logosLabel } =
    props.testimonials === undefined
      ? { ...lumen, ...props, testimonials: lumen.testimonials }
      : { ...props, testimonials: props.testimonials };
  return (
    <section
      data-slot="testimonials-01"
      aria-label="What customers say"
      className={`bg-background px-4 py-12 text-foreground sm:px-6 lg:py-16 ${className ?? ""}`}
    >
      <div className="mx-auto max-w-page">
        <ul className={`grid gap-4 ${columns(testimonials.length)}`}>
          {testimonials.map(({ quote, name, role, photo, rating }) => (
            <li key={name} className="flex">
              <Card render={<figure />} padding="lg" className="w-full">
                {rating === undefined ? null : <Stars rating={rating} />}
                <blockquote className="text-pretty text-base leading-relaxed">
                  <p>“{quote}”</p>
                </blockquote>
                <figcaption className="mt-auto flex items-center gap-3 pt-1">
                  <Avatar name={name} src={photo} size="lg" aria-hidden="true" />
                  <div className="min-w-0">
                    <cite className="font-semibold text-foreground not-italic">{name}</cite>
                    <p className="text-muted-foreground text-xs">{role}</p>
                  </div>
                </figcaption>
              </Card>
            </li>
          ))}
        </ul>
        {logos?.length ? (
          <div className="mt-12 flex flex-col gap-x-10 gap-y-4 text-muted-foreground lg:flex-row lg:items-center">
            {logosLabel ? <p className="shrink-0 text-sm">{logosLabel}</p> : null}
            <ul
              aria-label="Customers"
              className="flex flex-1 flex-wrap items-center gap-x-8 gap-y-3 font-semibold text-base lg:justify-between"
            >
              {logos.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </section>
  );
}

/** Five stars as one picture, read once as "Rated 5 out of 5". */
function Stars({ rating }: { rating: number }) {
  return (
    <div role="img" aria-label={`Rated ${rating} out of 5`} className="flex gap-1 text-chart-4">
      {[1, 2, 3, 4, 5].map((star) => (
        <Icon
          key={star}
          name="star"
          size="sm"
          data-filled={star <= Math.round(rating) ? "" : undefined}
          className="data-filled:fill-current"
        />
      ))}
    </div>
  );
}
