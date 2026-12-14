"use client";

import { FileUpload, type FileUploadProps } from ".";

/** Finishes at once: the playground shows the drop zone, not an upload. */
const upload = () => Promise.resolve();

/** One FileUpload with exactly the props the docs preview sets. */
export function FileUploadPlayground(props: Partial<FileUploadProps>) {
  return (
    <div className="flex w-full max-w-md flex-col">
      <FileUpload accept=".png,.jpg,.pdf" onUpload={upload} {...props} />
    </div>
  );
}
