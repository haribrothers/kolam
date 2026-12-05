"use client";

import type { ReactNode } from "react";
import { Sortable, SortableItem } from ".";
import { GripIcon } from "./sortable";
import { sortableStyles } from "./styles";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

const tasks = [
  { id: "design", label: "Design" },
  { id: "build", label: "Build" },
  { id: "launch", label: "Launch" },
];

const styles = sortableStyles();

/** A still picture of one item, for the drag states a states page can't hold mid-drag. */
function Still({ label, state }: { label: string; state?: "placeholder" | "lifted" | "focus" }) {
  return (
    <li
      className={styles.item({ class: "group/item" })}
      data-placeholder={state === "placeholder" ? "" : undefined}
    >
      <div
        data-state-focus={state === "focus" ? "" : undefined}
        className={styles.box({
          class: [styles.whole(), state === "lifted" ? styles.overlay() : undefined],
        })}
      >
        <span className={styles.grip()}>
          <GripIcon />
        </span>
        <span className={styles.content()}>{label}</span>
      </div>
    </li>
  );
}

/** Every state on the Sortable sheet: default, dragging with a placeholder, and keyboard. */
export function SortableStates() {
  return (
    <div className="grid max-w-4xl grid-cols-3 gap-4">
      <Panel label="default">
        <Sortable aria-label="Tasks" items={tasks} onReorder={() => {}}>
          {tasks.map((task) => (
            <SortableItem key={task.id} id={task.id}>
              {task.label}
            </SortableItem>
          ))}
        </Sortable>
      </Panel>
      <Panel label="dragging">
        <ul className="flex flex-col gap-2">
          <Still label="Design" />
          <Still label="Build" state="placeholder" />
          <Still label="Build" state="lifted" />
          <Still label="Launch" />
        </ul>
      </Panel>
      <Panel label="keyboard">
        <ul className="flex flex-col gap-2">
          <Still label="Design" />
          <Still label="Build" state="focus" />
          <Still label="Launch" />
        </ul>
        <p className={styles.status()}>Picked up Build. Use arrows, Space to drop.</p>
      </Panel>
    </div>
  );
}
