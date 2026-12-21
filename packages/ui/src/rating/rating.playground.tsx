"use client";

import { Rating, type RatingProps } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = { label: "Rate this course", defaultValue: 3 };

/** One Rating with exactly the props the docs preview sets. */
export function RatingPlayground(props: Partial<RatingProps>) {
  return <Rating label="Rate this course" defaultValue={3} {...props} />;
}
