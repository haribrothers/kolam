import { SideHover } from ".";

const places = [
  {
    image: "building",
    alt: "A curved building by a pool",
    title: "The Banyan Exchange",
    text: "Nine floors of studios round a still pool.",
    link: "See the studios",
  },
  {
    image: "room",
    alt: "A living room with a sofa",
    title: "House on Lake Road",
    text: "Three rooms round a courtyard in Kochi.",
    link: "See the house",
  },
];

export function SideHoverDemo() {
  return (
    <div className="grid w-full max-w-2xl gap-5 sm:grid-cols-2">
      {places.map(({ image, alt, title, text, link }) => (
        <SideHover
          key={title}
          content={
            <>
              <p className="m-0 font-semibold text-lg">{title}</p>
              <p className="m-0">{text}</p>
              <a
                href={`#${image}`}
                className="mt-1 inline-flex items-center rounded-control font-medium underline underline-offset-4 pointer-coarse:min-h-touch-min"
              >
                {link}
              </a>
            </>
          }
        >
          <img src={`/samples/images/${image}.webp`} alt={alt} className="aspect-4/5" />
        </SideHover>
      ))}
    </div>
  );
}
