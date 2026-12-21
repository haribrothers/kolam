"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "../../src/alert-dialog";
import { Icon } from "../../src/icon";
import { Marker } from "../../src/marker";
import { checkpointSample } from "./sample-data";

export interface AiCheckpointProps {
  id?: string;
  /** What the checkpoint is before, such as "before 3 files changed". */
  label?: string;
  /** What restoring changes, shown in the dialog that asks first. */
  description?: string;
  /** Called with the id once the person confirms. Without it there is no "Restore". */
  onRestore?: (id: string) => void;
  className?: string;
}

/**
 * A point in the thread to go back to: a "Checkpoint" line with a flag and "Restore", which asks
 * first and says what restoring changes. Cancel closes the dialog and focus goes back to "Restore".
 */
export function AiCheckpoint({
  id = checkpointSample.id,
  label = checkpointSample.label,
  description = checkpointSample.description,
  onRestore,
  className,
}: AiCheckpointProps) {
  return (
    <div data-slot="ai-checkpoint" className={`flex min-w-0 items-center gap-2 ${className ?? ""}`}>
      <Marker
        variant="separator"
        icon={<Icon name="flag" />}
        label={`Checkpoint · ${label}`}
        className="min-w-0 flex-1"
      />
      {onRestore ? (
        <AlertDialog onConfirm={() => onRestore(id)}>
          <AlertDialogTrigger
            variant="ghost"
            size="sm"
            className="h-7 shrink-0 gap-1.5 px-2 text-muted-foreground text-xs hover:text-foreground"
          >
            <Icon name="rotate-ccw" size="sm" />
            Restore
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Restore this checkpoint?</AlertDialogTitle>
              <AlertDialogDescription>{description}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel />
              <AlertDialogAction>Restore files</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
    </div>
  );
}
