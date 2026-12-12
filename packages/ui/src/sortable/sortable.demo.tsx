"use client";

import { useState } from "react";
import { Sortable, SortableItem, type SortableProps } from ".";

const initialTasks = [
  { id: "design", label: "Design" },
  { id: "build", label: "Build" },
  { id: "launch", label: "Launch" },
];

const initialColors = ["Vermilion", "Turmeric", "Peacock", "Neel", "Kumkum", "Henna"].map(
  (label) => ({ id: label.toLowerCase(), label }),
);

function byIds<T extends { id: string }>(list: T[], ids: string[]): T[] {
  return ids.flatMap((id) => list.filter((item) => item.id === id));
}

export function SortableDemo(preview: Partial<SortableProps>) {
  const [tasks, setTasks] = useState(initialTasks);
  const [colors, setColors] = useState(initialColors);
  return (
    <div className="flex max-w-xl flex-col gap-10">
      <section className="flex max-w-60 flex-col gap-2">
        <h2 id="tasks-heading" className="font-medium text-sm">
          Tasks
        </h2>
        <Sortable
          aria-labelledby="tasks-heading"
          items={tasks}
          onReorder={(ids) => setTasks(byIds(tasks, ids))}
          {...preview}
        >
          {tasks.map((task) => (
            <SortableItem key={task.id} id={task.id}>
              {task.label}
            </SortableItem>
          ))}
        </Sortable>
        <output data-testid="task-order" className="caption text-muted-foreground">
          {`Order: ${tasks.map((task) => task.label).join(", ")}`}
        </output>
      </section>
      <section className="flex flex-col gap-2">
        <h2 id="colors-heading" className="font-medium text-sm">
          Palette
        </h2>
        <Sortable
          aria-labelledby="colors-heading"
          orientation="grid"
          handle
          items={colors}
          onReorder={(ids) => setColors(byIds(colors, ids))}
        >
          {colors.map((color) => (
            <SortableItem key={color.id} id={color.id} label={color.label}>
              {color.label}
            </SortableItem>
          ))}
        </Sortable>
      </section>
    </div>
  );
}
