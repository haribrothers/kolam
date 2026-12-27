import type { ReactNode } from "react";
import { SecretReveal } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** The key masked, shown, and masked with another character. */
export function SecretRevealStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="masked">
        <SecretReveal value="sk_live_51Kx7Qm2NcR8vT4pLw9" />
      </Panel>
      <Panel label="shown">
        <SecretReveal value="sk_live_51Kx7Qm2NcR8vT4pLw9" defaultShown />
      </Panel>
      <Panel label="star mask, its own label">
        <SecretReveal value="whsec_9fA2kQ0bX7" label="Signing secret" mask="*" />
      </Panel>
    </div>
  );
}
