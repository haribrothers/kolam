"use client";

import { useState } from "react";
import { Button } from "../button";
import { Meter } from ".";

export function MeterDemo() {
  const [seats, setSeats] = useState(7);
  return (
    <div className="flex max-w-sm flex-col gap-6">
      <Meter value={2.1} max={10} label="Storage" valueText="2.1 of 10 GB" />
      <div className="flex flex-col gap-3" data-testid="seats">
        <Meter value={seats} max={10} high={8} label="Seats" />
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSeats((current) => Math.min(10, current + 1))}
          >
            Add a seat
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSeats((current) => Math.max(0, current - 1))}
          >
            Remove a seat
          </Button>
        </div>
      </div>
      <Meter
        value={500}
        max={500}
        high={400}
        label="AI generations"
        valueText="500 of 500"
        levelText={{ full: "Limit reached this month" }}
      />
    </div>
  );
}
