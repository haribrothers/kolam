"use client";

import { EmptyState } from "../empty-state";
import { Illustration } from ".";

export function IllustrationDemo() {
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex flex-wrap items-center justify-center gap-6">
        <Illustration name="no-results" size={120} />
        <Illustration name="success" size={120} title="All done" data-testid="illustration-named" />
        <Illustration name="offline" size={120} />
      </div>
      <EmptyState
        art={<Illustration name="empty-inbox" />}
        title="No messages yet"
        description="New messages show up here."
      />
    </div>
  );
}
