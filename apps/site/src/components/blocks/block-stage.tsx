"use client";

import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { ToggleGroup, ToggleGroupItem } from "@internal/ui/components/toggle-group";
import { Tooltip } from "@internal/ui/components/tooltip";
import { usePathname, useSearchParams } from "next/navigation";
import { type ReactNode, Suspense, useEffect, useRef, useState } from "react";
import { useWide } from "@/components/playground-frame/playground-frame";
import { MonitorIcon, PhoneIcon, TabletIcon } from "@/components/site/icons";
import {
  type BlockView,
  blockView,
  type PreviewDevice,
  previewDevice,
  previewDevices,
  previewFit,
} from "@/lib/blocks";
import { BlockCodeView } from "./block-code";
import { BlockPreview } from "./block-preview";
import { useShownTheme } from "./block-theme";

const icons = { desktop: MonitorIcon, tablet: TabletIcon, phone: PhoneIcon } as const;

/** Reads a choice from the address, and puts one there; the default leaves it out. */
function useAddress(): [
  { get(name: string): string | null },
  (name: string, value: string, fallback: string) => void,
] {
  const search = useSearchParams();
  const pathname = usePathname();
  return [
    search,
    (name, value, fallback) => {
      const next = new URLSearchParams(search);
      if (value === fallback) next.delete(name);
      else next.set(name, value);
      const query = next.toString();
      window.history.replaceState(null, "", query ? `${pathname}?${query}` : pathname);
    },
  ];
}

const views = [
  { value: "preview", label: "Preview" },
  { value: "code", label: "Code" },
];

function Views({ view, onChange }: { view: BlockView; onChange?: (view: BlockView) => void }) {
  return (
    <SegmentedControl
      aria-label="View"
      options={views}
      value={view}
      onValueChange={(value) => onChange?.(blockView(value))}
    />
  );
}

function ViewFromUrl() {
  const [search, change] = useAddress();
  return (
    <Views
      view={blockView(search.get("view"))}
      onChange={(view) => change("view", view, "preview")}
    />
  );
}

/** Switches the stage between the live preview and the block's code, kept in `?view=`. */
export function ViewToggle() {
  return (
    <Suspense fallback={<Views view="preview" />}>
      <ViewFromUrl />
    </Suspense>
  );
}

function PreviewOnlyFromUrl({ children }: { children: ReactNode }) {
  const [search] = useAddress();
  const hidden = blockView(search.get("view")) === "code";
  return <div className={`contents ${hidden ? "invisible max-md:hidden" : ""}`}>{children}</div>;
}

/**
 * Controls that only change the preview. Over the code they are gone, but on a wide screen they
 * keep their place, so the Preview / Code control stays under the pointer.
 */
export function PreviewOnly({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={children}>
      <PreviewOnlyFromUrl>{children}</PreviewOnlyFromUrl>
    </Suspense>
  );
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

/** The device shown until one is picked: a phone starts on Phone, where the block is readable. */
function useFirstDevice(): PreviewDevice {
  return useWide() ? "desktop" : "phone";
}

function DeviceFromUrl() {
  const [search, change] = useAddress();
  const first = useFirstDevice();
  return (
    <Devices
      device={previewDevice(search.get("device"), first)}
      onChange={(device) => change("device", device, first)}
    />
  );
}

/** Picks the width the stage previews the block at, kept in `?device=`: Desktop, Tablet or Phone. */
export function DeviceToggle() {
  return (
    <Suspense fallback={<Devices device="desktop" />}>
      <DeviceFromUrl />
    </Suspense>
  );
}

function Stage({
  name,
  title,
  device,
  view,
}: {
  name: string;
  title: string;
  device: PreviewDevice;
  view: BlockView;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);
  const theme = useShownTheme();
  useEffect(() => {
    if (!stage.current) return;
    const observer = new ResizeObserver(([entry]) => {
      // Behind the code it has no width; it keeps the last one, so it comes back as it was.
      const width = entry?.contentRect.width ?? 0;
      if (width > 0) setRoom(width);
    });
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);
  const code = view === "code";
  return (
    <section
      aria-label={code ? "Code" : "Preview"}
      data-slot="block-stage"
      data-device={device}
      className="overflow-hidden rounded-card border border-border bg-background-sunken"
    >
      {/* The preview stays loaded behind the code, so it comes back at once. */}
      <div ref={stage} hidden={code}>
        <BlockPreview
          name={name}
          title={title}
          fit={previewFit(device, room)}
          theme={theme ?? null}
        />
      </div>
      {code ? <BlockCodeView name={name} /> : null}
    </section>
  );
}

function StageFromUrl(props: { name: string; title: string }) {
  const search = useSearchParams();
  const first = useFirstDevice();
  return (
    <Stage
      {...props}
      device={previewDevice(search.get("device"), first)}
      view={blockView(search.get("view"))}
    />
  );
}

/**
 * The block live at the chosen device's width, centred on a sunken stage and scaled down when the
 * stage is narrower, so it never scrolls sideways; or its files, in the Code view.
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
