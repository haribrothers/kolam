"use client";

import { useState } from "react";
import { Rating, type RatingProps } from ".";

export function RatingDemo(preview: Partial<RatingProps>) {
  const [score, setScore] = useState(3);
  return (
    <div className="flex flex-col gap-5">
      <Rating label="Rate this course" value={score} onValueChange={setScore} {...preview} />
      <Rating label="Half stars" allowHalf defaultValue={3.5} size="lg" />
      <Rating label="Clearable" clearable defaultValue={2} size="sm" />
      <Rating label="Average" readOnly value={4.5} />
      <Rating label="Closed for reviews" disabled defaultValue={4} />
    </div>
  );
}
