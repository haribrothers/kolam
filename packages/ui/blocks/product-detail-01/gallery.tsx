"use client";

import { useRef, useState } from "react";
import { AspectRatio } from "../../src/aspect-ratio";
import { Badge } from "../../src/badge";
import { Carousel } from "../../src/carousel";
import { ToggleGroup, ToggleGroupItem } from "../../src/toggle-group";
import type { ProductPhoto } from "./sample-data";

/** The photos' own size in pixels, so the page keeps their room while they load. */
const size = { width: 960, height: 960 };
const thumbnail = { width: 160, height: 160 };

const altOf = (name: string, photo: ProductPhoto) => `${name}, ${photo.label.toLowerCase()}`;

/**
 * The photos: a rail of thumbnails beside the big one from 1024 px, and slides to swipe under it.
 * The first photo loads ahead of everything else, the others as they are needed.
 */
export function Gallery({ name, photos }: { name: string; photos: ProductPhoto[] }) {
  const [index, setIndex] = useState(0);
  // One photo leaves nothing to choose, and no need to say which one it is.
  if (photos.length === 1 && photos[0]) {
    return (
      <AspectRatio data-slot="product-photos" className="rounded-card bg-muted">
        <img src={photos[0].src} alt={name} {...size} {...loading(0)} />
      </AspectRatio>
    );
  }
  return (
    <>
      <Rail name={name} photos={photos} index={index} onIndexChange={setIndex} />
      <Carousel
        aria-label={`Photos of ${name}`}
        // Turning a tablet to the wide layout keeps the photo that was swiped to.
        onIndexChange={setIndex}
        // A finger swipes and the dots pick, so the arrows give their room to the photo.
        className="gap-1! lg:hidden [&>div:first-child>button]:hidden [&_[data-slot=carousel-viewport]]:rounded-card"
      >
        {photos.map((photo, at) => (
          <AspectRatio key={photo.src} className="rounded-card bg-muted">
            <img
              src={photo.src}
              alt={altOf(name, photo)}
              {...size}
              draggable={false}
              {...loading(at)}
            />
            <PhotoLabel>{photo.label}</PhotoLabel>
          </AspectRatio>
        ))}
      </Carousel>
    </>
  );
}

const loading = (at: number) =>
  at === 0 ? ({ fetchPriority: "high" } as const) : ({ loading: "lazy" } as const);

function PhotoLabel({ children }: { children: string }) {
  return (
    <Badge
      variant="outline"
      className="absolute start-3.5 bottom-3.5 z-2 size-auto! h-6! border-transparent! bg-surface! px-2.5!"
    >
      {children}
    </Badge>
  );
}

function Rail({
  name,
  photos,
  index,
  onIndexChange,
}: {
  name: string;
  photos: ProductPhoto[];
  index: number;
  onIndexChange: (index: number) => void;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const shown = photos[index] ?? photos[0];
  return (
    <div data-slot="product-photos" className="flex items-start gap-3 max-lg:hidden">
      <ToggleGroup
        ref={rail}
        type="single"
        required
        orientation="vertical"
        aria-label={`Photos of ${name}`}
        value={String(index)}
        onValueChange={(value) => onIndexChange(Number(value))}
        className="shrink-0 gap-2.5! border-0! bg-transparent! p-0!"
      >
        {photos.map((photo, at) => (
          <ToggleGroupItem
            key={photo.src}
            value={String(at)}
            aria-label={photo.label}
            // The arrow keys move the focus, and the photo goes with it. Coming in with Tab
            // changes nothing.
            onFocus={(event) => {
              if (rail.current?.contains(event.relatedTarget)) onIndexChange(at);
            }}
            className="size-18! overflow-visible! rounded-control! p-0! ring-primary ring-offset-background aria-pressed:ring-[1.5px] aria-pressed:ring-offset-2 aria-pressed:focus-visible:ring-0 aria-pressed:focus-visible:ring-offset-0"
          >
            <img
              src={photo.thumbnail}
              alt=""
              {...thumbnail}
              loading="lazy"
              className="size-full rounded-[inherit] object-cover"
            />
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <AspectRatio className="min-w-0 flex-1 rounded-card bg-muted">
        <div className="relative">
          {photos.map((photo, at) => (
            // One over the other, so the next photo fades in over the last instead of a blank.
            <img
              key={photo.src}
              src={photo.src}
              alt={at === index ? altOf(name, photo) : ""}
              aria-hidden={at === index ? undefined : true}
              data-shown={at === index ? "" : undefined}
              {...size}
              {...loading(at)}
              className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-(--duration-base) ease-standard data-shown:z-1 data-shown:opacity-100 motion-reduce:transition-none"
            />
          ))}
          <span role="status" className="contents">
            {shown ? <PhotoLabel>{shown.label}</PhotoLabel> : null}
          </span>
        </div>
      </AspectRatio>
    </div>
  );
}
