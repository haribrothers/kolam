import {
  cssLength,
  type SkeletonProps,
  type SkeletonRegionProps,
  shimmerKeyframes,
  skeletonStyles,
} from "./styles";

/**
 * A grey shape in place of content that is still loading. Screen readers skip it; put the
 * skeletons in a `SkeletonRegion` so the area reads as busy until the content arrives.
 */
export function Skeleton({
  width,
  height,
  shape,
  lines,
  className,
  style,
  children,
  ...props
}: SkeletonProps) {
  const styles = skeletonStyles({ shape });
  const size = { width: cssLength(width), height: cssLength(height), ...style };
  const keyframes = (
    <style href="kolam-shimmer" precedence="kolam">
      {shimmerKeyframes}
    </style>
  );
  if (lines && lines > 1) {
    return (
      <span
        data-slot="skeleton"
        aria-hidden="true"
        className={styles.lines({ className })}
        style={{ width: size.width, ...style }}
        {...props}
      >
        {keyframes}
        {Array.from({ length: lines }, (_, index) => (
          <span
            key={index}
            className={styles.root()}
            style={{ height: size.height, width: index === lines - 1 ? "60%" : undefined }}
          />
        ))}
      </span>
    );
  }
  return (
    <span
      data-slot="skeleton"
      aria-hidden="true"
      className={styles.root({ className })}
      style={size}
      {...props}
    >
      {keyframes}
      {children}
    </span>
  );
}

/**
 * The area that skeletons stand in for. While `loading` it is aria-busy, so screen readers wait
 * for the content, and it says `label` once; then it shows its children as they are.
 */
export function SkeletonRegion({
  loading = true,
  label = "Loading",
  className,
  children,
  ...props
}: SkeletonRegionProps) {
  return (
    <div
      data-slot="skeleton-region"
      aria-busy={loading}
      aria-live="polite"
      className={className}
      {...props}
    >
      {loading ? <span className="sr-only">{label}</span> : null}
      {children}
    </div>
  );
}
