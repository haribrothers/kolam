"use client";

import { Carousel, type CarouselProps } from ".";

const photos = [
  { title: "Saffron Cafe", tone: "bg-accent-subtle text-accent-text" },
  { title: "Nila Studios", tone: "bg-info-subtle text-info-text" },
  { title: "Indigo Prints", tone: "bg-success-subtle text-success-text" },
  { title: "Lotus Labs", tone: "bg-warning-subtle text-warning-text" },
];

function Slide({ title, tone }: { title: string; tone: string }) {
  return (
    <div
      className={`flex aspect-video items-center justify-center rounded-card font-medium text-sm ${tone}`}
    >
      {title}
    </div>
  );
}

export function CarouselDemo(preview: Partial<CarouselProps>) {
  return (
    <div className="flex max-w-xl flex-col gap-10">
      <Carousel aria-label="Featured customers" {...preview}>
        {photos.map((photo) => (
          <Slide key={photo.title} {...photo} />
        ))}
      </Carousel>
      <Carousel aria-label="Customer gallery" slidesPerView={2} loop>
        {[...photos, ...photos.slice(0, 2)].map((photo, i) => (
          <Slide key={i} {...photo} />
        ))}
      </Carousel>
      <Carousel aria-label="Highlights" autoplay={3000} loop>
        {photos.map((photo) => (
          <Slide key={photo.title} {...photo} />
        ))}
      </Carousel>
    </div>
  );
}
