import { FolderOpen } from ".";

const items = [
  "Rent receipt",
  "Lease, signed",
  "Meter reading",
  "Paint colours",
  "Keys, two sets",
].map((title) => ({ id: title, title, text: "Flat 4B" }));

/** The folder closed, open as a fan, and open with its papers in a row. */
export function FolderOpenStates() {
  return (
    <div data-reduced-motion="always" className="grid max-w-5xl grid-cols-3 gap-4">
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">closed</p>
        <FolderOpen label="Flat 4B" items={items} open={false} />
      </section>
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">fan, open</p>
        <FolderOpen label="Flat 4B" items={items} open />
      </section>
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">float, open</p>
        <FolderOpen label="Flat 4B" items={items} open style="float" />
      </section>
    </div>
  );
}
