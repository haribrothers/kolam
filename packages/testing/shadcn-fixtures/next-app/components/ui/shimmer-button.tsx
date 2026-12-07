import * as React from "react"

import { cn } from "@/lib/utils"

export function ShimmerButton({
  className,
  children,
  ...props
}: React.ComponentProps<"button">) {
  return (
    <button
      className={cn(
        "relative overflow-hidden rounded-full bg-primary px-6 py-2 text-primary-foreground shadow-[0_0_24px_var(--brand-glow)]",
        className
      )}
      {...props}
    >
      <span className="absolute inset-0 animate-pulse bg-white/10" />
      <span className="relative">{children}</span>
    </button>
  )
}
