"use client";

import { useState } from "react";
import { Button } from "../button";
import { Alert, type AlertProps } from ".";

export function AlertDemo(preview: Partial<AlertProps>) {
  const [showFailure, setShowFailure] = useState(true);
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <Alert variant="info" title="New version available" {...preview}>
        Kolam 1.4 adds the Gantt chart.
      </Alert>
      <Alert variant="success" title="Theme published">
        Your team will see it next time they open Studio.
      </Alert>
      <Alert
        variant="warning"
        title="2 seats left"
        action={
          <Button size="sm" variant="outline">
            Manage seats
          </Button>
        }
      >
        Your Team licence covers 10 people.
      </Alert>
      {showFailure ? (
        <Alert
          variant="danger"
          urgent
          title="Payment failed"
          onDismiss={() => setShowFailure(false)}
        >
          Check the card details and try again.
        </Alert>
      ) : (
        <Button variant="outline" onClick={() => setShowFailure(true)}>
          Show the payment alert
        </Button>
      )}
    </div>
  );
}
