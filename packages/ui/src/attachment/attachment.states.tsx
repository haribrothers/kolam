import type { ReactNode } from "react";
import { Attachment } from ".";
import { samplePicture } from "./attachment.demo";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex min-h-16 flex-wrap items-start gap-2">{children}</div>
    </section>
  );
}

const noop = () => {};

/** Every state on the Chat & code sheet: file, picture, uploading, error, read only and several. */
export function AttachmentStates() {
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-4">
      <Panel label="file · in the prompt">
        <Attachment name="q4-report.pdf" detail="PDF · 2.4 MB" onRemove={noop} />
      </Panel>
      <Panel label="image · thumbnail">
        <Attachment name="offsite-sunset.png" kind="image" src={samplePicture} onRemove={noop} />
      </Panel>
      <Panel label="image · in a message">
        <Attachment name="offsite-sunset.png" kind="image" src={samplePicture} />
      </Panel>
      <Panel label="uploading">
        <Attachment name="brand-guide.pdf" progress={64} onRemove={noop} />
      </Panel>
      <Panel label="error">
        <Attachment name="logo-hires.png" kind="image" error="Over 10 MB" onRemove={noop} />
      </Panel>
      <Panel label="in a message · read only">
        <Attachment name="invoice-0042.pdf" detail="PDF · 180 KB" href="#invoice-0042" />
      </Panel>
      <section className="col-span-2 flex flex-col gap-3 rounded-card border border-border p-4">
        <p className="caption text-muted-foreground">several · wraps</p>
        <div data-testid="attachment-row" className="flex max-w-md flex-wrap items-start gap-2">
          <Attachment name="q4-report.pdf" detail="PDF · 2.4 MB" onRemove={noop} />
          <Attachment name="notes.md" detail="Markdown · 4 KB" onRemove={noop} />
          <Attachment name="screen.png" kind="image" detail="PNG · 820 KB" onRemove={noop} />
        </div>
      </section>
    </div>
  );
}
