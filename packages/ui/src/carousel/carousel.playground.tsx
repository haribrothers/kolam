"use client";

import { Carousel, type CarouselProps } from ".";

const photos = [
  { title: "Saffron Cafe", tone: "bg-accent-subtle text-accent-text" },
  { title: "Nila Studios", tone: "bg-info-subtle text-info-text" },
  { title: "Indigo Prints", tone: "bg-success-subtle text-success-text" },
  { title: "Lotus Labs", tone: "bg-warning-subtle text-warning-text" },
];

/** One Carousel with exactly the props the docs preview sets. */
export function CarouselPlayground(props: Partial<CarouselProps>) {
  return (
    <div className="flex w-full max-w-xl flex-col">
      <Carousel aria-label="Featured customers" {...props}>
        {photos.map(({ title, tone }) => (
          <div
            key={title}
            className={`flex aspect-video items-center justify-center rounded-card font-medium text-sm ${tone}`}
          >
            {title}
          </div>
        ))}
      </Carousel>
    </div>
  );
}
