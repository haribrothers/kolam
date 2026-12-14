"use client";

import { Alert, type AlertProps } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = {
  title: "New version available",
  children: "Kolam 1.4 adds the Gantt chart.",
};

/** One Alert with exactly the props the docs preview sets. */
export function AlertPlayground(props: Partial<AlertProps>) {
  return (
    <div className="flex w-full max-w-xl flex-col">
      <Alert {...props} />
    </div>
  );
}
