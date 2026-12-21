"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Icon } from "../icon";
import {
  liftStyle,
  type RatingProps,
  radioPlace,
  ratingSteps,
  ratingStyles,
  starFill,
  starSize,
  starsLabel,
  useRating,
} from "./styles";

/**
 * A score out of `max` stars. It is a radio group: the arrow keys raise and lower the score, Home
 * and End go to the ends, and the pointer previews a score before the click picks it.
 */
export function Rating({
  value,
  defaultValue,
  onValueChange,
  max = 5,
  allowHalf = false,
  clearable = false,
  readOnly = false,
  disabled = false,
  size = "md",
  label,
  icon = "star",
  name,
  required = false,
  className,
  id,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
  "aria-required": ariaRequired,
  ...props
}: RatingProps) {
  const rating = useRating({
    value,
    defaultValue,
    onValueChange,
    max,
    allowHalf,
    clearable,
    disabled,
    readOnly,
    required,
    controlId: id,
    stateHover: (props as Record<string, unknown>)["data-state-hover"] as string | undefined,
  });
  const styles = ratingStyles({ size, readOnly });
  const stars = Array.from({ length: max }, (_, index) => index + 1);
  const steps = ratingSteps(max, allowHalf);
  const shownLabel = Boolean(label) && !labelledBy;
  const described =
    [
      describedBy,
      rating.current === 0 ? rating.ids.none : null,
      rating.missing ? rating.ids.error : null,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  const drawStar = (star: number) => (
    <>
      <Icon name={icon} size={starSize[size]} className={`${styles.empty()} fill-current`} />
      <span data-fill={starFill(star, rating.shown)} className={styles.fill()}>
        <Icon name={icon} size={starSize[size]} className="fill-current" />
      </span>
      <span data-fill={starFill(star, rating.shown)} className={styles.half()}>
        <Icon name={icon} size={starSize[size]} className="fill-current" />
      </span>
    </>
  );

  if (readOnly) {
    const picture = (
      <div
        {...props}
        id={id}
        role="img"
        aria-label={`Rated ${rating.current} out of ${max}`}
        aria-describedby={describedBy}
        data-slot="rating"
        data-readonly=""
        className={styles.root({ className: shownLabel ? undefined : className })}
      >
        {stars.map((star) => (
          <span key={star} data-slot="rating-star" data-star={star} className={styles.star()}>
            {drawStar(star)}
          </span>
        ))}
      </div>
    );
    if (!shownLabel) return picture;
    // The label still shows above a read-only score; the picture names itself with the score.
    return (
      <div data-slot="rating-field" className={styles.field({ className })}>
        <span className={styles.label()}>{label}</span>
        {picture}
      </div>
    );
  }

  const group = (
    <RadioGroup
      {...props}
      {...rating.handlers}
      ref={rating.rootRef}
      id={id}
      value={rating.current === 0 ? null : String(rating.current)}
      onValueChange={(next) => rating.choose(Number(next))}
      disabled={disabled}
      aria-label={shownLabel || rating.fieldLabel ? undefined : (ariaLabel ?? label)}
      aria-labelledby={shownLabel ? rating.ids.label : (labelledBy ?? rating.fieldLabel)}
      aria-describedby={described}
      aria-invalid={invalid || rating.missing || undefined}
      aria-required={ariaRequired || required || undefined}
      data-slot="rating"
      style={{ ...rating.spring, ...props.style }}
      className={styles.root({ className: shownLabel ? undefined : className })}
    >
      {stars.map((star) => (
        <span
          key={star}
          data-slot="rating-star"
          data-star={star}
          style={liftStyle(rating.hover, star)}
          className={styles.star()}
        >
          {drawStar(star)}
          {steps
            .filter((step) => Math.ceil(step) === star)
            .map((step) => (
              <Radio.Root
                key={step}
                value={String(step)}
                data-value={step}
                aria-label={starsLabel(step)}
                // A disabled rating is skipped by Tab, as a disabled radio group is natively.
                {...(disabled ? { tabIndex: -1 } : {})}
                onClick={rating.onRadioClick(step)}
                data-slot="rating-radio"
                className={`${styles.radio()} ${allowHalf ? (step === star ? radioPlace.end : radioPlace.start) : radioPlace.whole}`}
              />
            ))}
        </span>
      ))}
    </RadioGroup>
  );

  return (
    <div
      data-slot="rating-field"
      className={styles.field({ className: shownLabel ? className : undefined })}
    >
      {shownLabel ? (
        <span id={rating.ids.label} className={styles.label()}>
          {label}
        </span>
      ) : null}
      {group}
      {rating.current === 0 ? (
        <span id={rating.ids.none} className={styles.hidden()}>
          No rating
        </span>
      ) : null}
      <input
        ref={rating.inputRef}
        type="text"
        tabIndex={-1}
        aria-hidden="true"
        name={name}
        value={required && rating.current === 0 ? "" : String(rating.current)}
        required={required}
        disabled={disabled}
        onChange={() => {}}
        onInvalid={rating.onInvalid}
        className={styles.hidden()}
      />
      {rating.missing ? (
        <span id={rating.ids.error} className={styles.error()}>
          Choose a rating
        </span>
      ) : null}
    </div>
  );
}
