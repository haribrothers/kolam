import { HorizontalScroll } from ".";

const stops = [
  ["Varkala", "Cliffs, then a long swim before breakfast.", "cliffs"],
  ["Silent Valley", "Four days under one canopy.", "fern"],
  ["Spiti", "First light, and nobody else awake.", "mountains"],
  ["Tarkarli", "Black sand and a borrowed boat.", "shore"],
];

export function HorizontalScrollDemo() {
  return (
    <HorizontalScroll label="A year of walks">
      {stops.map(([name, text, photo]) => (
        <div key={name} className="flex flex-col gap-3">
          <img
            src={`/samples/images/${photo}.webp`}
            alt=""
            className="block h-72 w-full rounded-surface object-cover"
          />
          <p className="m-0 font-semibold text-foreground text-lg">{name}</p>
          <p className="m-0 text-muted-foreground">{text}</p>
        </div>
      ))}
    </HorizontalScroll>
  );
}
