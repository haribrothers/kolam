"use client";

import { Skeleton, type SkeletonProps } from ".";

/** One Skeleton with exactly the props the docs preview sets. */
export function SkeletonPlayground(props: Partial<SkeletonProps>) {
  return (
    <div className="flex w-full max-w-sm flex-col">
      <Skeleton width="60%" {...props} />
    </div>
  );
}
