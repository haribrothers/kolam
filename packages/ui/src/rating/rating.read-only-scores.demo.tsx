import { Rating } from ".";

const courses = [
  { title: "Design systems in practice", score: 4.5, reviews: 312 },
  { title: "Accessible forms", score: 4, reviews: 128 },
  { title: "Motion for interfaces", score: 3.5, reviews: 64 },
];

export function RatingReadOnlyScoresDemo() {
  return (
    <ul className="mx-auto flex w-full max-w-sm flex-col divide-y divide-border">
      {courses.map((course) => (
        <li key={course.title} className="flex items-center justify-between gap-4 py-3">
          <span className="font-medium text-sm">{course.title}</span>
          <span className="flex items-center gap-2">
            <Rating readOnly value={course.score} size="sm" />
            <span className="text-muted-foreground text-xs tabular-nums">
              {course.score} · {course.reviews}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
