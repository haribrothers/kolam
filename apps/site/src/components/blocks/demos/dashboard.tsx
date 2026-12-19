"use client";

import { Dashboard01 } from "@internal/ui/blocks/dashboard-01";
import { useEffect, useState } from "react";
import { SampleNote } from "./sample-server";

/**
 * The gallery's frame has no origin, and a browser blocks a download from it, so there the sample
 * says where the file can be had. On its own address it downloads. `?state=loading` shows the
 * skeletons.
 */
export function DashboardDemo() {
  const [framed, setFramed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState<string>();
  useEffect(() => {
    setFramed(window.origin === "null");
    setLoading(new URLSearchParams(window.location.search).get("state") === "loading");
  }, []);
  return (
    <>
      <Dashboard01 loading={loading} onExport={framed ? ({ name }) => setFile(name) : undefined} />
      <SampleNote>
        {file ? `${file} is ready. Open this block on its own to download it.` : ""}
      </SampleNote>
    </>
  );
}
