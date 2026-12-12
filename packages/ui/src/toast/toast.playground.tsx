"use client";

import { Toast, type ToastProps } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = {
  title: "Changes saved",
  description: "Your theme is live.",
  variant: "success",
};

/** One Toast with exactly the props the docs preview sets. */
export function ToastPlayground(props: Partial<ToastProps>) {
  return (
    <div className="flex w-full max-w-sm flex-col">
      <Toast
        title="Changes saved"
        description="Your theme is live."
        variant="success"
        className="shadow-none"
        {...props}
      />
    </div>
  );
}
