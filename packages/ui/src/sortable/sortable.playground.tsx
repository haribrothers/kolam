"use client";

import { useState } from "react";
import { Sortable, SortableItem, type SortableProps } from ".";

const initialTasks = [
  { id: "design", label: "Design" },
  { id: "build", label: "Build" },
  { id: "launch", label: "Launch" },
];

/** One Sortable with exactly the props the docs preview sets. */
export function SortablePlayground(props: Partial<SortableProps>) {
  const [tasks, setTasks] = useState(initialTasks);
  return (
    <div className="flex w-full max-w-xs flex-col">
      <Sortable
        aria-label="Tasks"
        items={tasks}
        onReorder={(ids) => setTasks(ids.flatMap((id) => tasks.filter((task) => task.id === id)))}
        {...props}
      >
        {tasks.map((task) => (
          <SortableItem key={task.id} id={task.id}>
            {task.label}
          </SortableItem>
        ))}
      </Sortable>
    </div>
  );
}
