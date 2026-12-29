"use client";

import { Button } from "@internal/ui/components/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@internal/ui/components/collapsible";
import { ColorPicker } from "@internal/ui/components/color-picker";
import { Input } from "@internal/ui/components/input";
import { NumberField } from "@internal/ui/components/number-field";
import { RadioGroup, RadioGroupItem } from "@internal/ui/components/radio-group";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { Select, SelectItem } from "@internal/ui/components/select";
import { Slider } from "@internal/ui/components/slider";
import { Switch } from "@internal/ui/components/switch";
import type { EffectPreset } from "@kolamui/schema";
import { type ReactNode, useId, useRef, useState } from "react";
import { useWide } from "@/components/playground-frame/playground-frame";
import { parseColour, toHex } from "@/lib/live-playground/colour";
import {
  type ControlValue,
  type ControlValues,
  easePath,
  type PlaygroundControl,
  sliderLabel,
} from "@/lib/live-playground/controls";

/** A choice of up to this many options is a segmented control; more is a select. */
const segmentedUpTo = 3;
/** The longest label a segment has room for in the panel, in characters; past it, a select. */
const segmentLabelUpTo = 14;
/** The room all the labels of a choice have together, in characters. */
const segmentLabelsUpTo = 27;

type ControlOf<K extends PlaygroundControl["control"]> = Extract<PlaygroundControl, { control: K }>;

function Row({
  label,
  value,
  children,
}: {
  label: ReactNode;
  value?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        {label}
        {value !== undefined ? (
          <span className="font-mono text-muted-foreground text-xs" data-slot="control-value">
            {value}
          </span>
        ) : null}
      </div>
      {children}
    </div>
  );
}

/**
 * Theme colours as round swatches, one radio each, painted in the stage's theme, then "Custom…"
 * for a colour of the reader's own. Arrow keys move between the swatches as in any radio group.
 */
function Swatches({
  control,
  value,
  onChange,
  scope,
}: {
  control: ControlOf<"color-token">;
  value: string;
  onChange: (value: string) => void;
  scope: Record<string, string | undefined>;
}) {
  const labelId = useId();
  const name = useId();
  const group = useRef<HTMLDivElement>(null);
  const custom = !control.options.some((option) => option.value === value);
  // The colour the picker opens with: the one shown now, as hex. Set while it is in use.
  const [picking, setPicking] = useState<string>();
  const openPicker = () => {
    const shown = group.current?.querySelector(`[data-swatch="${value}"]`);
    setPicking(toHex(shown ? getComputedStyle(shown).backgroundColor : value));
  };
  return (
    <Row
      label={
        <span id={labelId} className="text-foreground">
          {control.label}
        </span>
      }
      value={value}
    >
      <div
        ref={group}
        role="radiogroup"
        aria-labelledby={labelId}
        className="flex flex-wrap gap-1"
        data-control={control.prop}
      >
        {control.options.map((option) => (
          <label
            key={option.value}
            className="relative inline-flex size-7 items-center justify-center pointer-coarse:size-touch-min"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => {
                setPicking(undefined);
                onChange(option.value);
              }}
              aria-label={option.label}
              className="peer absolute inset-0 cursor-pointer appearance-none rounded-full"
            />
            {/* The swatch takes the colour from the stage's theme and mode. */}
            <span
              {...scope}
              aria-hidden="true"
              data-swatch={option.value}
              className={`pointer-events-none size-5 rounded-full border border-border ring-offset-2 ring-offset-surface peer-checked:ring-2 peer-checked:ring-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-focus-ring peer-focus-visible:outline-offset-2`}
              style={{ background: `var(--${option.value})` }}
            />
          </label>
        ))}
      </div>
      {custom || picking !== undefined ? (
        <ColorPicker
          // Opened by "Custom…", it is open at once; with a colour from the address it is closed.
          defaultOpen={picking !== undefined}
          aria-label={`Custom ${control.label.toLowerCase()}`}
          className="h-control-sm"
          value={custom ? pickerHex(value) : picking}
          onValueChange={(next) => {
            const colour = parseColour(next);
            if (colour) onChange(colour);
          }}
        />
      ) : (
        <Button
          variant="outline"
          size="sm"
          aria-label={`Custom ${control.label.toLowerCase()}…`}
          onClick={openPicker}
        >
          Custom…
        </Button>
      )}
    </Row>
  );
}

/** A custom colour as the six-digit hex the picker takes. */
const pickerHex = (colour: string) => (/^#[0-9a-f]{6}$/.test(colour) ? colour : toHex(colour));

/** Easing cards: a radio card per easing, with its curve drawn and its name. */
function EasingCards({
  control,
  value,
  onChange,
}: {
  control: ControlOf<"easing">;
  value: string;
  onChange: (value: string) => void;
}) {
  const labelId = useId();
  const size = 32;
  return (
    <Row
      label={
        <span id={labelId} className="text-foreground">
          {control.label}
        </span>
      }
      value={control.valueLabel ?? value}
    >
      <RadioGroup
        aria-labelledby={labelId}
        variant="cards"
        orientation="horizontal"
        value={value}
        disabled={control.disabled}
        onValueChange={onChange}
        data-control={control.prop}
        className={`grid gap-1.5 ${control.options.length > 4 ? "grid-cols-3" : "grid-cols-4"}`}
      >
        {control.options.map((option) => (
          <RadioGroupItem
            key={option.value}
            value={option.value}
            disabled={control.disabled}
            data-ease-card={option.value}
            className="min-w-0 flex-col items-center gap-1 p-1.5"
            label={
              <span className="flex flex-col items-center gap-1 text-xs">
                <svg
                  viewBox={`-2 -2 ${size + 4} ${size + 4}`}
                  aria-hidden="true"
                  focusable={false}
                  className="h-6 w-9 overflow-visible"
                  data-ease={option.value}
                >
                  <path
                    d={easePath(option.curve, size)}
                    className="fill-none stroke-accent"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
                {option.label}
              </span>
            }
          />
        ))}
      </RadioGroup>
    </Row>
  );
}

/** The small dot after a control's label once its value differs from the default. */
function ChangedDot() {
  return (
    <span
      aria-hidden="true"
      data-changed-dot=""
      className="ms-1.5 inline-block size-1.5 rounded-full bg-accent align-middle"
    />
  );
}

/** One control of a controls description, with its label; `changed` marks a changed value. */
export function Control({
  control,
  value,
  onChange,
  swatchScope = {},
  changed = false,
}: {
  control: PlaygroundControl;
  value: ControlValue;
  onChange: (value: ControlValue) => void;
  swatchScope?: Record<string, string | undefined>;
  changed?: boolean;
}) {
  const id = useId();
  const text = (
    <>
      {control.label}
      {changed ? <ChangedDot /> : null}
    </>
  );
  const label = (
    <label id={`${id}-label`} htmlFor={id} className="text-foreground">
      {text}
    </label>
  );
  // A choice is picked by its text; the value is the option's own, so a size of 64 stays a number.
  const choose = (next: string | null) => {
    if (control.control !== "select") return;
    const option = control.options.find((choice) => String(choice.value) === next);
    if (option) onChange(option.value);
  };
  switch (control.control) {
    case "slider":
      return (
        <Row
          label={
            <span id={`${id}-label`} className="text-foreground">
              {text}
            </span>
          }
          value={control.valueLabel ?? sliderLabel(control, Number(value))}
        >
          <Slider
            aria-labelledby={`${id}-label`}
            min={control.min}
            max={control.max}
            step={control.step}
            value={Number(value)}
            disabled={control.disabled}
            data-control={control.prop}
            onValueChange={(next) => onChange(Array.isArray(next) ? (next[0] ?? 0) : next)}
          />
        </Row>
      );
    case "select":
      if (
        control.appearance === "segmented" ||
        (control.appearance !== "select" &&
          control.options.length <= segmentedUpTo &&
          control.options.every((option) => option.label.length <= segmentLabelUpTo) &&
          control.options.reduce((sum, option) => sum + option.label.length, 0) <=
            segmentLabelsUpTo)
      ) {
        return (
          <Row
            label={
              <span id={`${id}-label`} className="text-foreground">
                {text}
              </span>
            }
          >
            <SegmentedControl
              size="sm"
              fullWidth
              aria-labelledby={`${id}-label`}
              data-control={control.prop}
              value={String(value)}
              disabled={control.disabled}
              onValueChange={choose}
              options={control.options.map((option) => ({
                value: String(option.value),
                label: option.label,
              }))}
            />
          </Row>
        );
      }
      return (
        <Row label={label}>
          <Select
            id={id}
            size="sm"
            aria-labelledby={`${id}-label`}
            data-control={control.prop}
            value={String(value)}
            disabled={control.disabled}
            onValueChange={choose}
          >
            {control.options.map((option) => (
              <SelectItem key={String(option.value)} value={String(option.value)}>
                {option.label}
              </SelectItem>
            ))}
          </Select>
        </Row>
      );
    case "toggle":
      return (
        <Switch
          size="sm"
          label={text}
          checked={value === true}
          onCheckedChange={(next) => onChange(next)}
          data-control={control.prop}
        />
      );
    case "text":
      return (
        <Row label={label}>
          <Input
            id={id}
            size="sm"
            value={String(value)}
            maxLength={control.max}
            data-control={control.prop}
            onChange={(event) => onChange(event.target.value)}
          />
        </Row>
      );
    case "number":
      return (
        <Row
          label={
            <span id={`${id}-label`} className="text-foreground">
              {text}
            </span>
          }
        >
          <NumberField
            size="sm"
            aria-labelledby={`${id}-label`}
            data-control={control.prop}
            min={control.min}
            max={control.max}
            step={control.step}
            value={Number(value)}
            disabled={control.disabled}
            // An empty field keeps the last number; the stage needs one.
            onValueChange={(next) => {
              if (next !== null) onChange(next);
            }}
          />
        </Row>
      );
    case "easing":
      return <EasingCards control={control} value={String(value)} onChange={onChange} />;
    case "color-token":
      return (
        <Swatches control={control} value={String(value)} onChange={onChange} scope={swatchScope} />
      );
  }
}

export interface ControlsPanelProps {
  /** What to tune: an item's `meta.controls`, or controls written the same way. */
  controls: readonly PlaygroundControl[];
  values: ControlValues;
  /** The item's named presets, the first of them its defaults; none, and there is no select. */
  presets?: readonly EffectPreset[];
  /** The preset the values match; undefined reads "Custom". */
  preset?: string;
  onPresetChange?: (name: string) => void;
  onChange: (prop: string, value: ControlValue) => void;
  /** The line under the controls, such as the item's reduced-motion form. */
  note?: ReactNode;
  /** Short lines above the note, such as why a control is off. Each is found by its id. */
  hints?: readonly { id: string; text: ReactNode }[];
  /** The stage's theme and mode attributes, so colour swatches show the stage's colours. */
  swatchScope?: Record<string, string | undefined>;
}

/**
 * The Preset select: the item's presets by name, and "Custom" while the values match none. That is
 * the empty select's text, not an option: an option that goes away as a preset is picked makes the
 * select put back the value it started with.
 */
function PresetRow({
  presets,
  preset,
  onChange,
}: {
  presets: readonly EffectPreset[];
  preset: string | undefined;
  onChange: (name: string) => void;
}) {
  const id = useId();
  return (
    <Row
      label={
        <label id={`${id}-label`} htmlFor={id} className="text-foreground">
          Preset
        </label>
      }
    >
      <Select
        id={id}
        size="sm"
        aria-labelledby={`${id}-label`}
        data-control="preset"
        value={preset ?? ""}
        placeholder="Custom"
        onValueChange={(next) => {
          if (next) onChange(next);
        }}
      >
        {presets.map((entry) => (
          <SelectItem key={entry.name} value={entry.name}>
            {entry.label}
          </SelectItem>
        ))}
      </Select>
    </Row>
  );
}

/** Controls side by side in the order given, split where their group changes. */
function groupsOf(controls: readonly PlaygroundControl[]) {
  const groups: { group: string | undefined; controls: PlaygroundControl[] }[] = [];
  for (const control of controls) {
    const group = "group" in control ? control.group : undefined;
    const last = groups.at(-1);
    if (last && last.group === group) last.controls.push(control);
    else groups.push({ group, controls: [control] });
  }
  return groups;
}

/**
 * An item's controls on the Props tab: its Preset select, then one control per entry of a controls
 * description, under their group headings. Each group folds; on a phone all start folded, so the
 * presets come first.
 */
export function ControlsPanel({
  controls,
  values,
  presets = [],
  preset,
  onPresetChange = () => {},
  onChange,
  note,
  hints = [],
  swatchScope = {},
}: ControlsPanelProps) {
  const wide = useWide();
  const rows = (list: readonly PlaygroundControl[]) =>
    list.map((control) => (
      <div key={control.prop} data-control-row="" className="flex flex-col">
        <Control
          control={control}
          value={values[control.prop] ?? control.default}
          onChange={(value) => onChange(control.prop, value)}
          swatchScope={swatchScope}
        />
      </div>
    ));
  return (
    <div data-testid="customise-controls" className="flex flex-col gap-5">
      {controls.length === 0 ? (
        <p className="text-foreground text-sm" data-testid="nothing-to-adjust">
          Nothing to adjust here
        </p>
      ) : null}
      {presets.length > 0 ? (
        <PresetRow presets={presets} preset={preset} onChange={onPresetChange} />
      ) : null}
      {groupsOf(controls).map(({ group, controls: list }) =>
        group === undefined ? (
          rows(list)
        ) : (
          <Collapsible key={group} defaultOpen={wide} className="border-border border-t pt-2">
            <h3 className="m-0 flex" data-control-group={group}>
              <CollapsibleTrigger className="-mx-2 flex-1">{group}</CollapsibleTrigger>
            </h3>
            <CollapsibleContent>
              <div className="flex flex-col gap-5 pt-1 pb-2">{rows(list)}</div>
            </CollapsibleContent>
          </Collapsible>
        ),
      )}
      {hints.map((hint) => (
        <p key={hint.id} className="text-muted-foreground text-xs" data-testid={hint.id}>
          {hint.text}
        </p>
      ))}
      {note ? (
        <p className="text-muted-foreground text-xs leading-relaxed" data-testid="customise-note">
          {note}
        </p>
      ) : null}
    </div>
  );
}
