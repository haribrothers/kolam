"use client";

import { useState } from "react";
import { Button } from "../button";
import { Skeleton, type SkeletonProps, SkeletonRegion } from ".";

const members = [
  { name: "Asha Kumar", email: "asha@acme.dev" },
  { name: "Ravi Shah", email: "ravi@acme.dev" },
];

export function SkeletonDemo(preview: Partial<SkeletonProps>) {
  const [loading, setLoading] = useState(true);
  return (
    <div className="flex max-w-md flex-col gap-6">
      <SkeletonRegion
        loading={loading}
        label="Loading members"
        className="flex flex-col gap-4"
        data-testid="members"
      >
        {loading
          ? members.map((member) => (
              <div key={member.email} className="flex items-center gap-3">
                <Skeleton shape="circle" width={40} height={40} />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton width="60%" {...preview} />
                  <Skeleton width="40%" />
                </div>
              </div>
            ))
          : members.map((member) => (
              <div key={member.email} className="flex flex-col">
                <span className="font-medium text-sm">{member.name}</span>
                <span className="text-muted-foreground text-sm">{member.email}</span>
              </div>
            ))}
      </SkeletonRegion>
      <Skeleton lines={3} />
      <Skeleton shape="rect" height={96} />
      <div>
        <Button variant="outline" onClick={() => setLoading((current) => !current)}>
          {loading ? "Show members" : "Load again"}
        </Button>
      </div>
    </div>
  );
}
