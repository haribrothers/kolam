import { ImageMorph } from ".";

const images = [
  { src: "/samples/images/mountains.webp", alt: "Mountains at dawn", title: "First light" },
  { src: "/samples/images/tram.webp", alt: "A tram on a hill street", title: "Up the hill" },
];

/** The slideshow at rest: several images, slides with titles, and one image on its own. */
export function ImageMorphStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">several images</p>
        <ImageMorph images={images} label="Travel photos" className="h-56" />
      </section>
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">transition: bend, dots</p>
        <ImageMorph
          images={images}
          transition="bend"
          dots
          label="Travel stories"
          className="h-56"
        />
      </section>
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">one image</p>
        <ImageMorph images={images.slice(1)} label="Tram" className="h-56" />
      </section>
    </div>
  );
}
