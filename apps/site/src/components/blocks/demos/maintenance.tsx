"use client";

import { Maintenance01 } from "@internal/ui/blocks/maintenance-01";
import { lumen } from "@internal/ui/blocks/maintenance-01/sample-data";
import { useEffect, useState } from "react";

/** `?state=started` shows the notice once the maintenance has begun. */
export function MaintenanceDemo() {
  const [now, setNow] = useState(lumen.now);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("state") === "started") setNow(lumen.start);
  }, []);
  return <Maintenance01 now={now} />;
}
