import { CardToDialog } from ".";

/** The card at rest, without the plus sign and without a picture. */
export function CardToDialogStates() {
  const image = (
    <img src="/samples/images/room.webp" alt="A living room with a sofa" className="h-32" />
  );
  return (
    <div className="grid max-w-3xl grid-cols-3 gap-6">
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">rest</p>
        <CardToDialog title="Teak lounge set" description="₹48,500" media={image}>
          Three seats and a side table.
        </CardToDialog>
      </section>
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">no plus sign</p>
        <CardToDialog title="Teak lounge set" description="₹48,500" media={image} hint={false}>
          Three seats and a side table.
        </CardToDialog>
      </section>
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">no picture</p>
        <CardToDialog title="Delivery" description="Tamil Nadu and Kerala">
          Two weeks, set up in your room.
        </CardToDialog>
      </section>
    </div>
  );
}
