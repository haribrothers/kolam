"use client";

import { Popover } from "@base-ui/react/popover";
import { useId } from "react";
import {
  areaGradient,
  type ColorPickerProps,
  colorPickerStyles,
  describeContrast,
  hueGradient,
  thumbWhite,
  useColorPicker,
  useEyeDropper,
} from "./styles";

type PanelProps = Pick<
  ColorPickerProps,
  "swatches" | "alpha" | "contrastAgainst" | "disabled" | "aria-label"
> & { picker: ReturnType<typeof useColorPicker>; className?: string };

function EyeDropperIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14.5 5.5l4 4M17 3a2.1 2.1 0 0 1 3 3l-2.5 2.5-3-3z" />
      <path d="M14.5 6.5L5 16v3h3l9.5-9.5" />
    </svg>
  );
}

function ContrastIcon({ level }: { level: "all" | "large" | "none" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {level === "all" ? (
        <path d="M5 12l5 5L20 7" />
      ) : (
        <>
          <path d="M12 4L2.5 20h19z" />
          <path d="M12 10v4M12 17h.01" />
        </>
      )}
    </svg>
  );
}

/** The area, hue, opacity, hex field, eyedropper, swatches and contrast check. */
function ColorPanel({
  picker,
  swatches,
  alpha,
  contrastAgainst,
  disabled,
  "aria-label": label,
  className,
}: PanelProps) {
  const styles = colorPickerStyles();
  const hexErrorId = useId();
  const eyeDropper = useEyeDropper((hex) => picker.setHex(hex));
  const { color, opaqueHex } = picker;
  const contrast = contrastAgainst ? describeContrast(opaqueHex, contrastAgainst) : null;
  const ring = thumbWhite();
  return (
    // biome-ignore lint/a11y/useSemanticElements: a group of colour controls, not form fields to submit together
    <div
      role="group"
      aria-label={label ?? "Colour"}
      aria-disabled={disabled || undefined}
      className={styles.panel({ className })}
      data-slot="color-picker-panel"
    >
      <div
        className={styles.area()}
        style={{ backgroundImage: areaGradient(color.h) }}
        onPointerDown={disabled ? undefined : picker.dragOn("area")}
      >
        <div
          role="slider"
          tabIndex={disabled ? -1 : 0}
          aria-label="Saturation and brightness"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(color.s)}
          aria-valuetext={`Saturation ${Math.round(color.s)}%, brightness ${Math.round(color.v)}%`}
          aria-disabled={disabled || undefined}
          className={styles.thumb()}
          style={{
            left: `${color.s}%`,
            top: `${100 - color.v}%`,
            backgroundColor: opaqueHex,
            borderColor: ring,
          }}
          onKeyDown={disabled ? undefined : picker.onAreaKeyDown}
        />
      </div>
      <div
        className={styles.track()}
        style={{ backgroundImage: hueGradient() }}
        onPointerDown={disabled ? undefined : picker.dragOn("hue")}
      >
        <div
          role="slider"
          tabIndex={disabled ? -1 : 0}
          aria-label="Hue"
          aria-valuemin={0}
          aria-valuemax={360}
          aria-valuenow={Math.round(color.h)}
          aria-valuetext={`${Math.round(color.h)} degrees`}
          aria-disabled={disabled || undefined}
          className={styles.sliderThumb()}
          style={{ left: `${(color.h / 360) * 100}%`, borderColor: ring, backgroundColor: ring }}
          onKeyDown={disabled ? undefined : picker.onHueKeyDown}
        />
      </div>
      {alpha ? (
        <div
          className={styles.track({ className: styles.checker() })}
          onPointerDown={disabled ? undefined : picker.dragOn("alpha")}
        >
          <div
            className="absolute inset-0 rounded-full"
            style={{ backgroundImage: `linear-gradient(to right, transparent, ${opaqueHex})` }}
          />
          <div
            role="slider"
            tabIndex={disabled ? -1 : 0}
            aria-label="Opacity"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(color.a * 100)}
            aria-valuetext={`${Math.round(color.a * 100)}%`}
            aria-disabled={disabled || undefined}
            className={styles.sliderThumb()}
            style={{ left: `${color.a * 100}%`, borderColor: ring, backgroundColor: ring }}
            onKeyDown={disabled ? undefined : picker.onAlphaKeyDown}
          />
        </div>
      ) : null}
      <div className={styles.row()}>
        <div className={styles.hexField()}>
          <input
            type="text"
            aria-label="Hex colour"
            spellCheck={false}
            autoComplete="off"
            disabled={disabled}
            className={styles.hex()}
            value={picker.draft}
            onChange={(event) => picker.onHexChange(event.target.value)}
            onBlur={picker.commitHex}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                picker.commitHex();
              }
            }}
            aria-invalid={picker.hexError ? true : undefined}
            aria-describedby={picker.hexError ? hexErrorId : undefined}
          />
          {picker.hexError ? (
            <p id={hexErrorId} className={styles.hexError()}>
              {picker.hexError}
            </p>
          ) : null}
        </div>
        {eyeDropper.supported ? (
          <button
            type="button"
            className={styles.iconButton()}
            aria-label="Pick a colour from the screen"
            disabled={disabled}
            onClick={eyeDropper.pick}
          >
            <EyeDropperIcon />
          </button>
        ) : null}
      </div>
      {swatches?.length ? (
        <div className={styles.swatches()}>
          {swatches.map((swatch) => (
            <button
              key={swatch}
              type="button"
              aria-label={swatch.toUpperCase()}
              aria-pressed={swatch.toUpperCase() === picker.hex}
              disabled={disabled}
              className={styles.swatch()}
              style={{ backgroundColor: swatch }}
              onClick={() => picker.setHex(swatch)}
            />
          ))}
        </div>
      ) : null}
      {contrast ? (
        <p className={colorPickerStyles({ level: contrast.level }).contrast()}>
          <ContrastIcon level={contrast.level} />
          {contrast.text}
        </p>
      ) : null}
    </div>
  );
}

/** Picks a colour by area, hue, opacity, hex value or swatch, in a popover or in place. */
export function ColorPicker({
  value,
  defaultValue,
  onValueChange,
  swatches,
  alpha = false,
  contrastAgainst,
  variant = "popover",
  container,
  defaultOpen,
  name,
  disabled,
  className,
  "aria-label": label,
  ...props
}: ColorPickerProps) {
  const styles = colorPickerStyles();
  const picker = useColorPicker({ value, defaultValue, onValueChange, alpha });
  const hidden = name ? <input type="hidden" name={name} value={picker.hex} /> : null;
  const panel = (
    <ColorPanel
      picker={picker}
      swatches={swatches}
      alpha={alpha}
      contrastAgainst={contrastAgainst}
      disabled={disabled}
      aria-label={label}
    />
  );

  if (variant === "inline") {
    return (
      <div className={styles.surface({ className: ["w-fit", className] })} data-slot="color-picker">
        {panel}
        {hidden}
      </div>
    );
  }

  return (
    <Popover.Root defaultOpen={defaultOpen}>
      <Popover.Trigger
        {...props}
        disabled={disabled}
        aria-label={label ? `${label}: ${picker.hex}` : undefined}
        className={styles.trigger({ className })}
        data-slot="color-picker"
      >
        <span
          aria-hidden="true"
          className={styles.triggerSwatch()}
          style={{ backgroundColor: picker.hex }}
        />
        <span className={styles.triggerText()}>
          <span className="sr-only">Colour </span>
          {picker.hex}
        </span>
      </Popover.Trigger>
      {hidden}
      <Popover.Portal container={container ?? undefined}>
        <Popover.Positioner side="bottom" align="start" sideOffset={6} className="z-(--z-modal)">
          <Popover.Popup
            aria-label={label ?? "Colour picker"}
            className={styles.popup({ className: styles.surface() })}
          >
            {panel}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
