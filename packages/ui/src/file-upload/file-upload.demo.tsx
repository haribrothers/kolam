"use client";

import { FileUpload, type FileUploadProps } from ".";

const MB = 1024 * 1024;

/** Pretends to upload: reports progress in steps, then finishes. */
function fakeUpload(_file: File, progress: (pct: number) => void): Promise<void> {
  return new Promise((resolve) => {
    let pct = 0;
    const timer = setInterval(() => {
      pct += 20;
      progress(pct);
      if (pct >= 100) {
        clearInterval(timer);
        resolve();
      }
    }, 300);
  });
}

export function FileUploadDemo(preview: Partial<FileUploadProps>) {
  return (
    <div className="flex max-w-md flex-col gap-8">
      <FileUpload
        accept=".png,.jpg,.pdf"
        maxSize={10 * MB}
        multiple
        onUpload={fakeUpload}
        {...preview}
      />
      <FileUpload variant="button" accept=".csv" maxSize={2 * MB} onUpload={fakeUpload}>
        Import contacts
      </FileUpload>
      <FileUpload variant="image" accept="image/*" maxSize={5 * MB} onUpload={fakeUpload} />
    </div>
  );
}
