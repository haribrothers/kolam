import { Button } from "../button";
import { EmptyState } from "../empty-state";
import { KolamPattern } from ".";

export function KolamPatternDemo() {
  return (
    <div className="flex flex-col gap-8">
      <EmptyState
        className="rounded-card border border-border bg-surface"
        art={<KolamPattern name="lotus" unfinished data-testid="empty-pattern" />}
        title="No projects yet"
        description="Start one and it will show here."
        action={<Button>New project</Button>}
      />
      <div className="flex items-center gap-8">
        <KolamPattern name="sikku" animate data-testid="first-pattern" />
        <KolamPattern name="wave" animate data-testid="later-pattern" />
      </div>
    </div>
  );
}
