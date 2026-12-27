import { Icon, type IconName } from "../../../src/icon";

/** A page that is still to be built: its name, and a place for what goes on it. */
export function PageToFill({ title, text, icon }: { title: string; text: string; icon: IconName }) {
  return (
    <>
      <h1 className="h3">{title}</h1>
      <div className="mt-5 flex min-h-72 flex-col items-center justify-center gap-3 rounded-card border border-input border-dashed px-6 py-12 text-center">
        <span
          aria-hidden="true"
          className="flex size-10 items-center justify-center rounded-control bg-muted text-muted-foreground"
        >
          <Icon name={icon} />
        </span>
        <p className="text-muted-foreground text-sm">{text}</p>
      </div>
    </>
  );
}
