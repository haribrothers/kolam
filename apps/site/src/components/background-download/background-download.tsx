"use client";

import { Button } from "@internal/ui/components/button";
import { type ComponentType, useCallback, useEffect, useRef, useState } from "react";
import { DownloadIcon } from "@/components/site/icons";
import type { DownloadRequest } from "@/lib/background-download/options";
import type { Capture } from "@/lib/background-download/render";
import type { ControlValues } from "@/lib/live-playground/controls";
import type { DownloadDialogProps } from "./download-dialog";

/** Where the making of a file is. It goes on while the dialog is closed. */
export type Making =
  | { state: "idle" }
  | { state: "making"; share: number }
  | { state: "done"; url: string; name: string; format: DownloadRequest["format"] }
  | { state: "failed" };

/** What the dialog works from, read when Download was pressed. */
interface Opened {
  Dialog: ComponentType<DownloadDialogProps>;
  capture: Capture;
  mp4: boolean;
}

/** Saves a file the page made. */
function save(url: string, name: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
}

/**
 * The Download button of a background's playground. Nothing that draws or writes files is fetched
 * until it is pressed: then it reads the stage as it is at that moment and opens the dialog.
 */
export function BackgroundDownload({
  name,
  settings,
  reduced,
  disabled,
}: {
  /** The background's registry item, such as `dawn-rays`. */
  name: string;
  /** Every control's value on the stage. */
  settings: ControlValues;
  /** The stage holds its still form, or the reader's system asks for less motion. */
  reduced: boolean;
  disabled?: boolean;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const [opened, setOpened] = useState<Opened>();
  const [open, setOpen] = useState(false);
  const [making, setMaking] = useState<Making>({ state: "idle" });
  const stop = useRef<AbortController | undefined>(undefined);
  const file = useRef<string | undefined>(undefined);

  const forget = useCallback(() => {
    if (file.current) URL.revokeObjectURL(file.current);
    file.current = undefined;
  }, []);
  useEffect(
    () => () => {
      stop.current?.abort();
      forget();
    },
    [forget],
  );

  const press = async () => {
    // A file still being made: show how far it is.
    if (opened && making.state === "making") return setOpen(true);
    const host = button.current
      ?.closest("[data-ready]")
      ?.querySelector<HTMLElement>(`[data-slot="${name}"]`);
    const [{ DownloadDialog }, { captureBackground }, { canMakeMp4 }, { frames }] =
      await Promise.all([
        import("./download-dialog"),
        import("@/lib/background-download/render"),
        import("@/lib/background-download/mp4"),
        import("@internal/ui/frames"),
      ]);
    const [create, mp4] = await Promise.all([frames[name]?.(), canMakeMp4()]);
    if (!host || !create) return;
    forget();
    setMaking({ state: "idle" });
    setOpened({
      Dialog: DownloadDialog,
      capture: captureBackground(name, host, create, settings),
      mp4,
    });
    setOpen(true);
  };

  const make = async (capture: Capture, request: DownloadRequest, fileName: string) => {
    const controller = new AbortController();
    stop.current = controller;
    forget();
    setMaking({ state: "making", share: 0 });
    try {
      const { makeFile } = await import("@/lib/background-download/make");
      const blob = await makeFile(
        capture,
        request,
        (share) => setMaking({ state: "making", share }),
        controller.signal,
      );
      controller.signal.throwIfAborted();
      const url = URL.createObjectURL(blob);
      file.current = url;
      save(url, fileName);
      setMaking({ state: "done", url, name: fileName, format: request.format });
    } catch {
      setMaking(controller.signal.aborted ? { state: "idle" } : { state: "failed" });
    }
  };

  const percent = making.state === "making" ? Math.floor(making.share * 100) : 0;
  return (
    <>
      <Button
        ref={button}
        variant="outline"
        size="sm"
        disabled={disabled}
        onClick={press}
        data-testid="background-download"
        className="gap-1.5"
      >
        {making.state === "making" && !open ? (
          `Making… ${percent}%`
        ) : (
          <>
            <DownloadIcon className="size-3.5" />
            {/* A phone's bar has room for the icon alone. */}
            <span className="max-sm:sr-only">Download</span>
          </>
        )}
      </Button>
      {/* The dialog has a status line of its own; this one speaks while it is closed. */}
      <span role="status" className="sr-only">
        {open ? "" : statusOf(making)}
      </span>
      {opened ? (
        <opened.Dialog
          open={open}
          onOpenChange={setOpen}
          capture={opened.capture}
          mp4={opened.mp4}
          reduced={reduced}
          making={making}
          onMake={(request, fileName) => make(opened.capture, request, fileName)}
          onCancel={() => stop.current?.abort()}
          onSave={save}
        />
      ) : null}
    </>
  );
}

/** What a screen reader hears when a file is ready or couldn't be made. */
export const statusOf = (making: Making): string =>
  making.state === "done"
    ? "Download ready"
    : making.state === "failed"
      ? "Couldn't make the file. Try a smaller size."
      : "";
