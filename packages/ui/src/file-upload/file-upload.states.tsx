"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { FileUpload } from ".";

const MB = 1024 * 1024;

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
}

/** A file of a given size without allocating it. */
function sample(name: string, type: string, size: number): File {
  const file = new File([""], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

/** Fires a drag event at the dropzone once, as a person dragging these files would. */
function Dragged({
  event,
  files,
  children,
}: {
  event: "dragenter" | "drop";
  files: File[];
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const fired = useRef(false);
  useEffect(() => {
    const target = ref.current?.querySelector("button");
    if (!target || fired.current) return;
    fired.current = true;
    const data = new DataTransfer();
    for (const file of files) data.items.add(file);
    target.dispatchEvent(
      new DragEvent(event, { bubbles: true, cancelable: true, dataTransfer: data }),
    );
  }, [event, files]);
  return <div ref={ref}>{children}</div>;
}

// The upload for the states: brief.pdf stays at 60 %, anything else finishes at once.
const upload = (file: File, progress: (pct: number) => void) => {
  if (file.name === "brief.pdf") {
    progress(60);
    return new Promise<void>(() => {});
  }
  return Promise.resolve();
};

const uploading = [
  sample("brief.pdf", "application/pdf", 1.2 * MB),
  sample("logo.png", "image/png", 240 * 1024),
];
const tooBig = [sample("video.mov", "video/quicktime", 84 * MB)];

/** Every state on the file upload sheet: idle, drag over, uploading, too big, plus the button variant and disabled. */
export function FileUploadStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="idle">
        <FileUpload accept=".png,.jpg,.pdf" maxSize={10 * MB} multiple onUpload={upload} />
      </Panel>
      <Panel label="drag over">
        <Dragged event="dragenter" files={uploading}>
          <FileUpload accept=".png,.jpg,.pdf" maxSize={10 * MB} multiple onUpload={upload} />
        </Dragged>
      </Panel>
      <Panel label="uploading">
        <Dragged event="drop" files={uploading}>
          <FileUpload
            variant="button"
            accept=".png,.jpg,.pdf"
            maxSize={10 * MB}
            multiple
            onUpload={upload}
          />
        </Dragged>
      </Panel>
      <Panel label="too big">
        <Dragged event="drop" files={tooBig}>
          <FileUpload variant="button" maxSize={10 * MB} multiple onUpload={upload} />
        </Dragged>
      </Panel>
      <Panel label="button only">
        <FileUpload variant="button" accept="image/*" maxSize={5 * MB} onUpload={upload} />
      </Panel>
      <Panel label="disabled">
        <FileUpload accept=".png,.jpg,.pdf" maxSize={10 * MB} disabled onUpload={upload} />
      </Panel>
    </div>
  );
}
