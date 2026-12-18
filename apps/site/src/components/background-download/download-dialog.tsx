"use client";

import { Button } from "@internal/ui/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@internal/ui/components/dialog";
import { NumberField } from "@internal/ui/components/number-field";
import { Progress } from "@internal/ui/components/progress";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { Select, SelectItem } from "@internal/ui/components/select";
import { useId, useState } from "react";
import {
  type DownloadFormat,
  type DownloadRequest,
  fileName,
  fitSize,
  formats,
  lengthsOf,
  parseSize,
  sizeLabel,
  sizes,
  smallestSide,
} from "@/lib/background-download/options";
import type { Capture } from "@/lib/background-download/render";
import { type Making, statusOf } from "./background-download";

export interface DownloadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  capture: Capture;
  /** This browser can write H.264. */
  mp4: boolean;
  /** Start on a picture, and play nothing by itself. */
  reduced: boolean;
  making: Making;
  onMake: (request: DownloadRequest, fileName: string) => void;
  onCancel: () => void;
  onSave: (url: string, fileName: string) => void;
}

const formatNames = Object.keys(formats) as DownloadFormat[];
const custom = "custom";

/** Format, size and length of a background's file, then how far its making is, then the file. */
export function DownloadDialog({
  open,
  onOpenChange,
  capture,
  mp4,
  reduced,
  making,
  onMake,
  onCancel,
  onSave,
}: DownloadDialogProps) {
  const id = useId();
  const [format, setFormat] = useState<DownloadFormat>(
    reduced || capture.still || !mp4 ? "jpg" : "mp4",
  );
  const [size, setSize] = useState<string>(sizes[0]);
  const [width, setWidth] = useState<number | null>(1600);
  const [height, setHeight] = useState<number | null>(900);
  const [length, setLength] = useState("6");

  const asked = size === custom ? { width: width ?? 0, height: height ?? 0 } : parseSize(size);
  const complete = asked.width >= smallestSide && asked.height >= smallestSide;
  const fitted = complete ? fitSize(format, asked) : undefined;
  const choices = lengthsOf(format);
  const seconds = choices.includes(Number(length)) ? Number(length) : (choices.at(-1) ?? 0);
  const clip = choices.length > 0;
  const busy = making.state === "making";

  return (
    <Dialog open={open} onOpenChange={onOpenChange} size="sm">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Download background</DialogTitle>
          <DialogDescription>
            The background alone, as it is on the stage now. The file is made in your browser.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (fitted && !busy) {
              onMake({ format, size: fitted, seconds }, fileName(capture.name, format, fitted));
            }
          }}
        >
          <div className="flex flex-col gap-2">
            <span id={`${id}-format`} className="font-medium text-sm">
              Format
            </span>
            <SegmentedControl
              fullWidth
              aria-labelledby={`${id}-format`}
              aria-describedby={`${id}-note`}
              disabled={busy}
              value={format}
              onValueChange={(next) => setFormat(next as DownloadFormat)}
              options={formatNames.map((value) => ({
                value,
                label: formats[value].label,
                disabled: value === "mp4" && !mp4,
              }))}
            />
            <div id={`${id}-note`} className="flex flex-col gap-1 text-muted-foreground text-xs">
              {mp4 ? null : <p className="m-0">This browser can't make MP4 files.</p>}
              {format === "gif" ? (
                <p className="m-0">
                  GIF has 256 colours, so gradients may show bands. MP4 looks better.
                </p>
              ) : null}
            </div>
          </div>
          <div className="flex gap-3">
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <label htmlFor={`${id}-size`} className="font-medium text-sm">
                Size
              </label>
              <Select id={`${id}-size`} value={size} onValueChange={setSize} disabled={busy}>
                {sizes.map((value) => (
                  <SelectItem key={value} value={value}>
                    {sizeLabel(parseSize(value))}
                  </SelectItem>
                ))}
                <SelectItem value={custom}>Custom size</SelectItem>
              </Select>
            </div>
            {clip ? (
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <label htmlFor={`${id}-length`} className="font-medium text-sm">
                  Length
                </label>
                <Select
                  id={`${id}-length`}
                  value={String(seconds)}
                  onValueChange={setLength}
                  disabled={busy}
                >
                  {choices.map((value) => (
                    <SelectItem key={value} value={String(value)}>
                      {`${value} seconds`}
                    </SelectItem>
                  ))}
                </Select>
              </div>
            ) : null}
          </div>
          {size === custom ? (
            <div className="grid grid-cols-2 gap-3">
              <NumberField
                label="Width"
                unit="px"
                min={smallestSide}
                max={formats[format].longest}
                value={width ?? undefined}
                onValueChange={setWidth}
                disabled={busy}
              />
              <NumberField
                label="Height"
                unit="px"
                min={smallestSide}
                max={formats[format].longest}
                value={height ?? undefined}
                onValueChange={setHeight}
                disabled={busy}
              />
            </div>
          ) : null}
          {fitted && (fitted.width !== asked.width || fitted.height !== asked.height) ? (
            <p className="m-0 text-muted-foreground text-xs" data-testid="fitted-size">
              {`${formats[format].label} files stop at ${formats[format].longest} px, so this one is ${sizeLabel(fitted)}.`}
            </p>
          ) : null}
          {busy ? (
            <Progress
              label={`Making ${formats[format].label}`}
              // A picture is drawn in one go.
              value={clip ? Math.floor(making.share * 100) : null}
            />
          ) : null}
          {making.state === "done" ? (
            <Made making={making} reduced={reduced} onSave={onSave} />
          ) : null}
          <p
            role="status"
            className={making.state === "failed" ? "m-0 text-danger-text text-sm" : "sr-only"}
          >
            {statusOf(making)}
          </p>
          <DialogFooter>
            {busy ? (
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            ) : (
              <DialogClose>Close</DialogClose>
            )}
            <Button type="submit" disabled={busy || !fitted}>
              Download
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** The file that was just saved. A clip plays here by itself, except with reduced motion. */
function Made({
  making,
  reduced,
  onSave,
}: {
  making: Extract<Making, { state: "done" }>;
  reduced: boolean;
  onSave: DownloadDialogProps["onSave"];
}) {
  const { url, name, format } = making;
  const frame =
    "max-h-40 w-full rounded-card border border-border bg-background-sunken object-contain";
  return (
    <div className="flex flex-col gap-2" data-testid="download-ready">
      {format === "mp4" ? (
        <video
          src={url}
          className={frame}
          aria-label="The clip you made"
          autoPlay={!reduced}
          controls={reduced}
          loop
          muted
          playsInline
        />
      ) : format === "gif" && reduced ? null : (
        <img src={url} alt="The file you made" className={frame} />
      )}
      <p className="m-0 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="break-all text-muted-foreground">{name}</span>
        <Button type="button" variant="ghost" size="sm" onClick={() => onSave(url, name)}>
          Save again
        </Button>
      </p>
    </div>
  );
}
