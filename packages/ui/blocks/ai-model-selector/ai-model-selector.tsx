"use client";

import { useState } from "react";
import { Button } from "../../src/button";
import {
  DropdownMenu,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
} from "../../src/dropdown-menu";
import { Icon } from "../../src/icon";
import { SegmentedControl } from "../../src/segmented-control";
import { type Effort, type ModelOption, modelSample } from "./sample-data";

export type { Effort, ModelOption } from "./sample-data";

const efforts: { value: Effort; label: string }[] = [
  { value: "quick", label: "Quick" },
  { value: "balanced", label: "Balanced" },
  { value: "thorough", label: "Thorough" },
];

export interface AiModelSelectorProps {
  /** The models the app offers. No list ships: only these show. */
  models?: ModelOption[];
  /** The chosen model's value, when you control it. */
  model?: string;
  onModelChange?: (value: string) => void;
  /** How hard it thinks. The choice shows only with `onEffortChange`. */
  effort?: Effort;
  onEffortChange?: (value: Effort) => void;
  /** sm: the 28 px trigger that sits in a prompt's toolbar. */
  size?: "sm" | "md";
  className?: string;
}

/**
 * The model menu: the app's models, each with a line on what it is for and the current one marked,
 * then how hard it thinks. Choosing a model closes the menu; the effort changes with the arrow keys
 * and leaves it open.
 */
export function AiModelSelector({
  models = modelSample.models,
  model,
  onModelChange,
  effort,
  onEffortChange,
  size = "md",
  className,
}: AiModelSelectorProps) {
  const [open, setOpen] = useState(false);
  const [ownModel, setOwnModel] = useState(model ?? models[0]?.value ?? "");
  const [ownEffort, setOwnEffort] = useState<Effort>(effort ?? modelSample.effort);
  const chosen = models.find((item) => item.value === (model ?? ownModel)) ?? models[0];
  const shownEffort = effort ?? ownEffort;
  const effortLabel = efforts.find((item) => item.value === shownEffort)?.label;
  const withEffort = onEffortChange !== undefined;
  if (!chosen) return null;
  const label = withEffort ? `${chosen.label} · ${effortLabel}` : chosen.label;
  return (
    <DropdownMenu
      open={open}
      onOpenChange={setOpen}
      align="start"
      side={size === "sm" ? "top" : "bottom"}
      className="w-72"
      trigger={
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={`Model: ${label}`}
          data-slot="ai-model-selector"
          endIcon={<Icon name="chevron-down" />}
          className={`gap-1 font-normal text-muted-foreground hover:text-foreground ${size === "sm" ? "h-7 px-2 text-xs" : ""} ${className ?? ""}`}
        >
          {label}
        </Button>
      }
    >
      <DropdownMenuRadioGroup
        label="Model"
        value={chosen.value}
        onValueChange={(next) => {
          if (model === undefined) setOwnModel(next);
          onModelChange?.(next);
          setOpen(false);
        }}
      >
        {models.map((item) => (
          <DropdownMenuRadioItem key={item.value} value={item.value} label={item.label}>
            <span className="flex min-w-0 flex-col">
              <span className="truncate">{item.label}</span>
              {item.description ? (
                <span className="text-muted-foreground text-xs">{item.description}</span>
              ) : null}
            </span>
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
      {withEffort ? (
        <>
          <DropdownMenuSeparator />
          {/* The arrow keys belong to the options here, not to the menu around them. */}
          {/* biome-ignore lint/a11y/useSemanticElements: a group inside a menu, not a form fieldset */}
          <div
            role="group"
            aria-label="How hard it thinks"
            className="flex flex-col gap-2 px-2 pt-1.5 pb-2"
            onKeyDown={(event) => {
              if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
                event.stopPropagation();
              }
            }}
          >
            <span aria-hidden="true" className="font-medium text-muted-foreground text-xs">
              How hard it thinks
            </span>
            <SegmentedControl
              size="sm"
              fullWidth
              aria-label="How hard it thinks"
              options={efforts}
              value={shownEffort}
              onValueChange={(next) => {
                const value = next as Effort;
                if (effort === undefined) setOwnEffort(value);
                onEffortChange?.(value);
              }}
            />
          </div>
        </>
      ) : null}
    </DropdownMenu>
  );
}
