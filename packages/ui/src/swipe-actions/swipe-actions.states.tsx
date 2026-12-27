import { SwipeActions } from ".";

const actions = [
  { label: "Archive", onSelect: () => {} },
  { label: "Delete", destructive: true, onSelect: () => {} },
];

/** A row at rest, with its More actions button, in a list. */
export function SwipeActionsStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
        <p className="caption text-muted-foreground">at rest</p>
        <div className="overflow-hidden rounded-card border border-border">
          <SwipeActions actions={actions} moreLabel="More actions for Saffron Cafe">
            <div className="flex flex-col px-4 py-3">
              <span className="font-medium text-foreground text-sm">Saffron Cafe</span>
              <span className="text-muted-foreground text-sm">Autumn menu proofs</span>
            </div>
          </SwipeActions>
        </div>
      </section>
    </div>
  );
}
