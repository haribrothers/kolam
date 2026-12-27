import { SideHover } from ".";

const words = (
  <>
    <p className="m-0 font-semibold text-lg">Tea above Munnar</p>
    <p className="m-0">Two leaves and a bud, picked by hand.</p>
  </>
);
const image = (
  <img src="/samples/images/fern.webp" alt="A fern unfurling in a forest" className="h-44" />
);

/** The card at rest and with a link. Hover or focus it to see its caption. */
export function SideHoverStates() {
  return (
    <div className="grid max-w-3xl grid-cols-3 gap-6">
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">rest</p>
        <SideHover content={words}>{image}</SideHover>
      </section>
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">a link</p>
        <SideHover content={words} href="#munnar" aria-label="Tea above Munnar">
          {image}
        </SideHover>
      </section>
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">lighter shade</p>
        <SideHover content={words} shade={0.4}>
          {image}
        </SideHover>
      </section>
    </div>
  );
}
