"use client";

import { Select, SelectItem } from "@internal/ui/components/select";
import { Toggle } from "@internal/ui/components/toggle";
import { fieldSurface } from "@internal/ui/system/control";
import { type ReactNode, useId } from "react";
import {
  type PreviewLook,
  previewLookNames,
  previewLooks,
} from "@/lib/components/preview-settings";

/** The short name a tile shows where the full one doesn't fit. */
const tileText: Partial<Record<PreviewLook, string>> = { enterprise: "Enterp." };

/** A setting in the rail: its label at the left and the control at the right. */
export function InlineRow({
  labelId,
  label,
  children,
  className,
}: {
  labelId: string;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex items-center justify-between gap-3 text-sm ${className ?? ""}`}>
      <span id={labelId} className="text-foreground">
        {label}
      </span>
      <div className="w-34">{children}</div>
    </div>
  );
}

/** The theme a playground's stage is drawn in, as a select under its label. */
export function ThemeRow({
  themes,
  value,
  onChange,
  disabled,
}: {
  themes: readonly { id: string; name: string }[];
  value: string | undefined;
  onChange: (theme: string) => void;
  disabled?: boolean;
}) {
  const labelId = useId();
  return (
    <div className="flex flex-col gap-2 text-sm">
      <span id={labelId} className="text-foreground">
        Theme
      </span>
      <Select
        aria-labelledby={labelId}
        size="sm"
        value={value}
        disabled={disabled}
        onValueChange={onChange}
      >
        {themes.map((option) => (
          <SelectItem key={option.id} value={option.id}>
            {option.name}
          </SelectItem>
        ))}
      </Select>
    </div>
  );
}

/**
 * The five look tiles: each draws a small field with the look's own tokens on the look's own
 * ground, with its name, as a toggle button; the pressed one is the look the preview uses.
 */
export function LookTiles({
  look,
  onChange,
}: {
  look: PreviewLook;
  onChange: (look: PreviewLook) => void;
}) {
  const labelId = useId();
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span id={labelId} className="text-foreground">
          Look
        </span>
        <span className="font-mono text-muted-foreground text-xs" data-testid="look-name">
          {previewLookNames[look]}
        </span>
      </div>
      {/* biome-ignore lint/a11y/useSemanticElements: a row of toggle buttons, not a form fieldset. */}
      <div role="group" aria-labelledby={labelId} className="grid grid-cols-5 gap-1.5">
        {previewLooks.map((id) => (
          <Toggle
            key={id}
            variant="outline"
            size="sm"
            pressed={look === id}
            onPressedChange={() => onChange(id)}
            data-look-tile={id}
            className="h-auto! min-w-0 flex-col gap-1 px-0.5 pt-1.5 pb-1 font-normal text-[0.625rem] text-muted-foreground aria-pressed:bg-surface aria-pressed:text-foreground aria-pressed:ring-1 aria-pressed:ring-foreground aria-pressed:hover:bg-hover"
          >
            <span
              aria-hidden="true"
              data-look={id}
              className="flex h-4.5 w-7 shrink-0 items-center justify-center overflow-hidden rounded-badge"
            >
              <span className={`block h-3 w-5.5 ${fieldSurface}`} />
            </span>
            {tileText[id] ? (
              <>
                <span aria-hidden="true">{tileText[id]}</span>
                <span className="sr-only">{previewLookNames[id]}</span>
              </>
            ) : (
              previewLookNames[id]
            )}
          </Toggle>
        ))}
      </div>
    </div>
  );
}
