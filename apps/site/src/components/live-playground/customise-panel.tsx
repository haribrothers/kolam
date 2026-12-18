"use client";

import { Button } from "@internal/ui/components/button";
import { Input } from "@internal/ui/components/input";
import { NumberField } from "@internal/ui/components/number-field";
import { RadioGroup, RadioGroupItem } from "@internal/ui/components/radio-group";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { Select, SelectItem } from "@internal/ui/components/select";
import { Slider } from "@internal/ui/components/slider";
import { Switch } from "@internal/ui/components/switch";
import { focusRing } from "@internal/ui/system/control";
import { type ReactNode, useId, useState } from "react";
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
 * Theme colours as round swatches, one radio each, painted in the stage's theme. Arrow keys move
 * between them as in any radio group.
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
              onChange={() => onChange(option.value)}
              aria-label={option.label}
              className="peer absolute inset-0 cursor-pointer appearance-none rounded-full"
            />
            {/* The swatch takes the colour from the stage's theme and mode. */}
            <span
              {...scope}
              aria-hidden="true"
              className={`pointer-events-none size-5 rounded-full border border-border ring-offset-2 ring-offset-surface peer-checked:ring-2 peer-checked:ring-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-focus-ring peer-focus-visible:outline-offset-2`}
              style={{ background: `var(--${option.value})` }}
            />
          </label>
        ))}
      </div>
    </Row>
  );
}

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
          control.options.every((option) => option.label.length <= segmentLabelUpTo))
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

/** A group of settings above the controls, under its own small heading. */
export interface CustomiseGroup {
  id: string;
  title: string;
  /** Said at the right of the heading, such as "every page". */
  aside?: string;
  content: ReactNode;
}

/** A group's heading: 11 px uppercase, with its aside at the right. */
function GroupHeading({
  id,
  title,
  aside,
  level,
}: {
  id: string;
  title: string;
  aside?: string;
  level: 3 | 4;
}) {
  const Tag = level === 3 ? "h3" : "h4";
  return (
    <Tag
      id={id}
      className="flex items-baseline justify-between gap-3 font-medium text-[0.6875rem] text-muted-foreground uppercase tracking-wide"
    >
      {title}
      {aside ? <span className="normal-case tracking-normal">{aside}</span> : null}
    </Tag>
  );
}

function Group({
  id,
  title,
  aside,
  level,
  children,
}: {
  id: string;
  title: string;
  aside?: string;
  level: 3 | 4;
  children: ReactNode;
}) {
  const headingId = useId();
  return (
    // biome-ignore lint/a11y/useSemanticElements: a group of settings under a heading, not a form fieldset.
    <div
      role="group"
      aria-labelledby={headingId}
      data-group={id}
      className="flex flex-col gap-4 border-border not-first:border-t not-first:pt-5"
    >
      <GroupHeading id={headingId} title={title} aside={aside} level={level} />
      {children}
    </div>
  );
}

export interface CustomisePanelProps {
  /** What to tune: an item's `meta.controls`, or controls written the same way. */
  controls: readonly PlaygroundControl[];
  /** Groups of settings above the controls, such as a preview's theme and look. */
  groups?: readonly CustomiseGroup[];
  /**
   * Puts the controls in a group of their own under this heading, with a line under them such as
   * the props no control sets; left out with no controls.
   */
  controlsGroup?: { title: string; aside?: string; footer?: ReactNode };
  values: ControlValues;
  onChange: (prop: string, value: ControlValue) => void;
  /** Every control back to its default. */
  onReset: () => void;
  /** The line under the controls, such as the item's reduced-motion form. */
  note?: ReactNode;
  /** Short lines above the note, such as why a control is off. Each is found by its id. */
  hints?: readonly { id: string; text: ReactNode }[];
  /** The stage's theme and mode attributes, so colour swatches show the stage's colours. */
  swatchScope?: Record<string, string | undefined>;
  /** The panel heading's level; its groups' headings sit one below. */
  headingLevel?: 2 | 3;
  /** A button at the end of the heading row from 640 px, such as one that folds the panel. */
  action?: ReactNode;
  className?: string;
}

/**
 * The "Customise" panel: one control per entry of a controls description, with Reset. Under
 * 640 px it is collapsed behind its heading until opened.
 */
export function CustomisePanel({
  controls,
  groups = [],
  controlsGroup,
  values,
  onChange,
  onReset,
  note,
  hints = [],
  swatchScope = {},
  headingLevel = 3,
  action,
  className,
}: CustomisePanelProps) {
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  const headingId = useId();
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const groupLevel = headingLevel === 2 ? 3 : 4;
  const controlRows = controls.map((control) => (
    <Control
      key={control.prop}
      control={control}
      value={values[control.prop] ?? control.default}
      onChange={(value) => onChange(control.prop, value)}
      swatchScope={swatchScope}
    />
  ));
  return (
    <section
      aria-labelledby={headingId}
      data-testid="customise-panel"
      data-open={open ? "" : undefined}
      className={`flex flex-col gap-4 p-4 ${className ?? ""}`}
    >
      <div className="flex items-center justify-between gap-3">
        <Heading id={headingId} className="font-semibold text-foreground text-sm">
          {/* On a phone the heading opens and closes the panel; from 640 px it is always open. */}
          <button
            type="button"
            aria-expanded={open}
            aria-controls={bodyId}
            onClick={() => setOpen((current) => !current)}
            className={`inline-flex min-h-8 items-center gap-2 rounded-control pointer-coarse:min-h-touch-min sm:hidden ${focusRing}`}
          >
            Customise
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable={false}
              className={`size-4 fill-none stroke-current transition-transform duration-(--duration-fast) ${open ? "rotate-180" : ""}`}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
          <span className="max-sm:hidden">Customise</span>
        </Heading>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            className={open ? "" : "max-sm:hidden"}
          >
            Reset
          </Button>
          {action ? <div className="max-sm:hidden">{action}</div> : null}
        </div>
      </div>
      <div
        id={bodyId}
        data-testid="customise-controls"
        className={`flex-col gap-5 ${open ? "flex" : "flex max-sm:hidden"}`}
      >
        {groups.map((group) => (
          <Group
            key={group.id}
            id={group.id}
            title={group.title}
            aside={group.aside}
            level={groupLevel}
          >
            {group.content}
          </Group>
        ))}
        {controlsGroup ? (
          controls.length > 0 ? (
            <Group
              id="controls"
              title={controlsGroup.title}
              aside={controlsGroup.aside}
              level={groupLevel}
            >
              {controlRows}
              {controlsGroup.footer}
            </Group>
          ) : null
        ) : (
          controlRows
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
    </section>
  );
}
