import { Testimonials01 } from "../../../blocks/testimonials-01/testimonials-01";
import { testimonial } from "./content";
import { sectionAnchor } from "./page-section";

/** What one customer says, on a band of its own between the features and the prices. */
export function Testimonial() {
  return (
    <div
      id="customers"
      className={`${sectionAnchor} my-11 border-border border-y bg-background-sunken px-4 pt-16 pb-6 text-foreground sm:px-6`}
    >
      <h2 className="h2 mx-auto max-w-2xl text-balance text-center max-md:text-2xl!">
        {testimonial.title}
      </h2>
      <Testimonials01
        testimonials={[testimonial.quote]}
        className="bg-transparent! px-0! pt-8! pb-10! [&_blockquote]:text-xl! [&_blockquote]:leading-normal! md:[&_blockquote]:text-2xl!"
      />
    </div>
  );
}
