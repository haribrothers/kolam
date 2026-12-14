"use client";

import { Avatar, AvatarGroup } from "@internal/ui/components/avatar";
import { Badge } from "@internal/ui/components/badge";
import { Switch } from "@internal/ui/components/switch";
import { Toast } from "@internal/ui/components/toast";
import type { CSSProperties, ReactNode } from "react";
import { floating } from "./content";
import { plainToast } from "./styles";

/** A level chip floating beside the copy, bobbing at its own pace. */
function Chip({
  pace,
  framed = true,
  className,
  children,
}: {
  pace: Record<string, string | number>;
  framed?: boolean;
  className: string;
  children: ReactNode;
}) {
  return (
    <div
      data-slot="hero-chip"
      style={pace as CSSProperties}
      className={`home-bob absolute ${framed ? "flex h-11 items-center gap-2.5 rounded-card border border-border bg-popover px-3.5 font-medium text-[0.84375rem] text-foreground shadow-overlay" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * The four chips floating around the hero copy on a wide screen. They are pictures of real
 * components, so assistive technology skips them and nothing in them takes focus.
 */
export function HeroChips() {
  return (
    <div data-slot="hero-chips" aria-hidden="true" inert className="max-xl:hidden">
      <Chip pace={floating(9, 0)} className="start-[9%] top-[16.625rem]">
        <Switch size="sm" checked aria-label="Weekly digest" />
        Weekly digest
      </Chip>
      <Chip pace={floating(10, 3)} className="start-[14%] top-[31rem]">
        <AvatarGroup size="sm">
          <Avatar name="Asha Kumar" seed="AK" />
          <Avatar name="Ravi Shah" seed="RS" />
          <Avatar name="Divya Menon" seed="DM" />
        </AvatarGroup>
        3 editing
      </Chip>
      <Chip framed={false} pace={floating(11, 5)} className="end-[10%] top-[14.75rem]">
        <Toast variant="success" title="Changes saved" className={plainToast} />
      </Chip>
      <Chip pace={floating(8, 1.5)} className="end-[13%] top-[29.75rem]">
        <Badge variant="success" className="rounded-full">
          Paid
        </Badge>
        <span className="tabular-nums">$1,240.00</span>
      </Chip>
    </div>
  );
}
