"use client";

import { ToggleGroup, ToggleGroupItem } from "@internal/ui/components/toggle-group";
import { Tooltip } from "@internal/ui/components/tooltip";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { MonitorIcon, PhoneIcon, TabletIcon } from "@/components/site/icons";
import { type PreviewDevice, previewDevice, previewDevices, previewFit } from "@/lib/blocks";
import { BlockPreview } from "./block-preview";
import { useShownTheme } from "./block-theme";

const icons = { desktop: MonitorIcon, tablet: TabletIcon, phone: PhoneIcon } as const;

/** The chosen device, kept in `?device=` so a shared address shows the same width. */
function useDevice(): [PreviewDevice, (device: PreviewDevice) => void] {
  const search = useSearchParams();
  const pathname = usePathname();
  return [
    previewDevice(search.get("device")),
    (device) => {
      const next = new URLSearchParams(search);
      if (device === "desktop") next.delete("device");
      else next.set("device", device);
      const query = next.toString();
      window.history.replaceState(null, "", query ? `${pathname}?${query}` : pathname);
    },
  ];
}

function Devices({
  device,
  onChange,
}: {
  device: PreviewDevice;
  onChange?: (device: PreviewDevice) => void;
}) {
  return (
    <ToggleGroup
      type="single"
      required
      aria-label="Preview width"
      value={device}
      onValueChange={(value) => onChange?.(previewDevice(String(value)))}
    >
      {previewDevices.map(({ id, label }) => {
        const DeviceIcon = icons[id];
        return (
          <Tooltip key={id} content={label}>
            <ToggleGroupItem value={id} aria-label={label}>
              <DeviceIcon />
            </ToggleGroupItem>
          </Tooltip>
        );
      })}
    </ToggleGroup>
  );
}

function DeviceFromUrl() {
  const [device, setDevice] = useDevice();
  return <Devices device={device} onChange={setDevice} />;
}

/** Picks the width the stage previews the block at: Desktop, Tablet or Phone. */
export function DeviceToggle() {
  return (
    <Suspense fallback={<Devices device="desktop" />}>
      <DeviceFromUrl />
    </Suspense>
  );
}

function Stage({ name, title, device }: { name: string; title: string; device: PreviewDevice }) {
  const stage = useRef<HTMLElement>(null);
  const [room, setRoom] = useState(0);
  const theme = useShownTheme();
  useEffect(() => {
    if (!stage.current) return;
    const observer = new ResizeObserver(([entry]) => setRoom(entry?.contentRect.width ?? 0));
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);
  return (
    <section
      ref={stage}
      aria-label="Preview"
      data-slot="block-stage"
      data-device={device}
      className="overflow-hidden rounded-card border border-border bg-background-sunken"
    >
      <BlockPreview
        name={name}
        title={title}
        fit={previewFit(device, room)}
        theme={theme ?? null}
      />
    </section>
  );
}

function StageFromUrl(props: { name: string; title: string }) {
  const [device] = useDevice();
  return <Stage {...props} device={device} />;
}

/**
 * The block live at the chosen device's width, centred on a sunken stage and scaled down when the
 * stage is narrower, so it never scrolls sideways.
 */
export function BlockStage(props: { name: string; title: string }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-100 rounded-card border border-border bg-background-sunken" />
      }
    >
      <StageFromUrl {...props} />
    </Suspense>
  );
}
