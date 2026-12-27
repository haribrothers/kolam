"use client";

import { useState } from "react";
import { Button } from "../button";
import { UndoAction } from ".";

/** Deleting a theme offers Undo for five seconds; Undo brings it back. */
export function UndoActionDemo() {
  const [round, setRound] = useState(0);
  const [state, setState] = useState<"kept" | "deleted" | "gone">("kept");
  return (
    <div className="flex min-h-32 w-80 flex-col items-center gap-4">
      <p className="m-0 text-muted-foreground text-sm" data-testid="undo-outcome">
        {state === "kept" ? "Theme: Monsoon" : state === "deleted" ? "Deleting…" : "Theme deleted"}
      </p>
      {state === "deleted" ? (
        <UndoAction
          key={round}
          data-testid="undo-action"
          onUndo={() => setState("kept")}
          onExpire={() => setState("gone")}
        />
      ) : (
        <Button
          variant="outline"
          onClick={() => {
            setRound((count) => count + 1);
            setState("deleted");
          }}
        >
          Delete theme
        </Button>
      )}
    </div>
  );
}
