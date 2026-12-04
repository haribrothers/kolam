import type { ReactNode } from "react";
import { Skeleton, SkeletonRegion } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <SkeletonRegion label={`Loading ${label}`} className="flex flex-col gap-3">
        {children}
      </SkeletonRegion>
    </section>
  );
}

/** Every state on the Skeleton sheet: text, a profile, a card and table rows. */
export function SkeletonStates() {
  return (
    <div className="grid max-w-5xl grid-cols-4 gap-4">
      <Panel label="text">
        <Skeleton lines={3} />
      </Panel>
      <Panel label="profile">
        <div className="flex items-center gap-3">
          <Skeleton shape="circle" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton width="70%" />
            <Skeleton width="45%" />
          </div>
        </div>
      </Panel>
      <Panel label="card">
        <div className="flex flex-col gap-3 rounded-card border border-border p-3">
          <Skeleton shape="rect" height={72} />
          <Skeleton width="65%" />
          <Skeleton width="35%" />
        </div>
      </Panel>
      <Panel label="table rows">
        {["a", "b", "c", "d"].map((row) => (
          <div key={row} className="grid grid-cols-[2fr_3fr_1fr] gap-3">
            <Skeleton />
            <Skeleton />
            <Skeleton />
          </div>
        ))}
      </Panel>
    </div>
  );
}
