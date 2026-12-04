"use client";

import { useState } from "react";
import { Switch } from ".";

export function SwitchDemo() {
  const [airplane, setAirplane] = useState(false);
  return (
    <div className="flex max-w-sm flex-col gap-5">
      <Switch label="Airplane mode" checked={airplane} onCheckedChange={setAirplane} />
      <Switch label="Wi-Fi" defaultChecked />
      <Switch label="Compact" size="sm" defaultChecked />
      <Switch label="Managed by admin" disabled />
      <Switch label="Product analytics" description="Off by default" />
    </div>
  );
}
