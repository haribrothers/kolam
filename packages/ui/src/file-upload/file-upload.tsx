"use client";

import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { type FileUploadProps, fileUploadStyles } from "./styles";

type Status = "uploading" | "done" | "rejected" | "failed";

interface Entry {
  id: number;
  file: File;
  status: Status;
  progress: number;
  error?: string;
  preview?: string;
}

/** File sizes in binary units with short labels: "240 kB", "1.2 MB", "84 MB". */
export function formatBytes(bytes: number): string {
  const units = ["B", "kB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  const rounded = unit === 0 || value >= 10 ? Math.round(value) : Math.round(value * 10) / 10;
  return `${rounded} ${units[unit]}`;
}

const typeLabels: Record<string, string> = {
  "image/*": "images",
  "video/*": "videos",
  "audio/*": "audio",
  "image/jpeg": "JPG",
  ".jpeg": "JPG",
  "image/svg+xml": "SVG",
  "application/pdf": "PDF",
  "text/plain": "TXT",
};

/** Short names for the accepted types, in order and without repeats: ["PNG", "JPG", "PDF"]. */
function acceptLabels(accept: string | undefined): string[] {
  if (!accept) return [];
  const labels = accept
    .split(",")
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean)
    .map(
      (token) =>
        typeLabels[token] ??
        (token.startsWith(".") ? token.slice(1) : (token.split("/")[1] ?? token)).toUpperCase(),
    );
  return [...new Set(labels)];
}

/** "PNG, JPG or PDF". */
function listWords(words: string[]): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} or ${words.at(-1)}`;
}

function accepts(file: File, accept: string | undefined): boolean {
  if (!accept) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept
    .split(",")
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean)
    .some((token) => {
      if (token.startsWith(".")) return name.endsWith(token);
      if (token.endsWith("/*")) return type.startsWith(token.slice(0, -1));
      return type === token;
    });
}

function FileIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
    </svg>
  );
}

function UploadIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 16V4M6 10l6-6 6 6M4 20h16" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

function DoneIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12l3 3 5-6" />
    </svg>
  );
}

function ErrorIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9l6 6M15 9l-6 6" />
    </svg>
  );
}

/** Picks files by drop or browse, checks type and size, then lists each upload with its progress. */
export function FileUpload({
  accept,
  maxSize,
  multiple = false,
  onUpload,
  variant = "dropzone",
  hint,
  onRemove,
  disabled,
  children,
  className,
  id,
  "aria-label": label,
}: FileUploadProps) {
  const styles = fileUploadStyles();
  const inputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const hintId = useId();
  const nextId = useRef(0);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [dragging, setDragging] = useState(false);
  // Previews to release when their row goes or the component unmounts.
  const previews = useRef(new Map<number, string>());

  useEffect(() => {
    const urls = previews.current;
    return () => {
      for (const url of urls.values()) URL.revokeObjectURL?.(url);
    };
  }, []);

  const types = useMemo(() => listWords(acceptLabels(accept)), [accept]);
  const hintText =
    hint ??
    ([types, maxSize ? `up to ${formatBytes(maxSize)}` : ""].filter(Boolean).join(" · ") ||
      undefined);

  const patch = (entryId: number, change: Partial<Entry>) =>
    setEntries((current) =>
      current.map((entry) => (entry.id === entryId ? { ...entry, ...change } : entry)),
    );

  const release = (entryId: number) => {
    const url = previews.current.get(entryId);
    if (url) URL.revokeObjectURL?.(url);
    previews.current.delete(entryId);
  };

  const addFiles = (list: FileList | File[] | null) => {
    if (!list || disabled) return;
    const files = multiple ? [...list] : [...list].slice(0, 1);
    if (files.length === 0) return;
    const added: Entry[] = files.map((file) => {
      const entryId = nextId.current++;
      let error: string | undefined;
      if (!accepts(file, accept))
        error = types ? `Only ${types} files` : "This file type is not allowed";
      else if (maxSize !== undefined && file.size > maxSize) {
        error = `Over the ${formatBytes(maxSize)} limit`;
      }
      let preview: string | undefined;
      if (variant === "image" && !error && file.type.startsWith("image/")) {
        preview = typeof URL.createObjectURL === "function" ? URL.createObjectURL(file) : undefined;
        if (preview) previews.current.set(entryId, preview);
      }
      return {
        id: entryId,
        file,
        status: error ? "rejected" : "uploading",
        progress: 0,
        error,
        preview,
      };
    });
    if (!multiple) for (const entry of entries) release(entry.id);
    setEntries((current) => (multiple ? [...current, ...added] : added));
    // Each accepted file uploads on its own; a rejected one never reaches onUpload.
    for (const entry of added) {
      if (entry.status !== "uploading") continue;
      const report = (pct: number) =>
        patch(entry.id, { progress: Math.min(100, Math.max(0, Math.round(pct))) });
      onUpload(entry.file, report).then(
        () => patch(entry.id, { status: "done", progress: 100 }),
        () => patch(entry.id, { status: "failed", error: "Upload failed" }),
      );
    }
  };

  const remove = (entry: Entry) => {
    release(entry.id);
    setEntries((current) => current.filter((e) => e.id !== entry.id));
    onRemove?.(entry.file);
  };

  const browse = () => {
    if (!disabled) inputRef.current?.click();
  };

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    addFiles(event.target.files);
    // Lets the person pick the same file again.
    event.target.value = "";
  };

  const dragProps = {
    onDragEnter: (event: DragEvent<HTMLElement>) => {
      event.preventDefault();
      if (!disabled) setDragging(true);
    },
    onDragOver: (event: DragEvent<HTMLElement>) => {
      event.preventDefault();
      if (!disabled) {
        event.dataTransfer.dropEffect = "copy";
        setDragging(true);
      }
    },
    onDragLeave: (event: DragEvent<HTMLElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
    },
    onDrop: (event: DragEvent<HTMLElement>) => {
      event.preventDefault();
      setDragging(false);
      addFiles(event.dataTransfer.files);
    },
  };

  const idle = multiple ? "Drop files or" : "Drop a file or";

  return (
    <div className={styles.root({ className })} data-slot="file-upload">
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={onChange}
        disabled={disabled}
        hidden
        tabIndex={-1}
        aria-hidden="true"
      />
      {variant === "button" ? (
        <div className={styles.buttonRow()}>
          <button
            type="button"
            id={id}
            className={styles.button()}
            onClick={browse}
            disabled={disabled}
            aria-label={label}
            aria-describedby={hintText ? hintId : undefined}
            {...dragProps}
          >
            <UploadIcon />
            {children ?? (multiple ? "Upload files" : "Upload a file")}
          </button>
          {hintText ? (
            <span id={hintId} className={styles.hint()}>
              {hintText}
            </span>
          ) : null}
        </div>
      ) : (
        <button
          type="button"
          id={id}
          className={styles.dropzone()}
          onClick={browse}
          disabled={disabled}
          data-dragging={dragging || undefined}
          aria-label={label}
          aria-labelledby={label ? undefined : titleId}
          aria-describedby={hintText ? hintId : undefined}
          {...dragProps}
        >
          <UploadIcon className={styles.dropIcon()} />
          <span id={titleId} className={styles.dropTitle()}>
            {dragging ? (
              "Drop to upload"
            ) : (
              <>
                {idle} <span className={styles.browse()}>browse</span>
              </>
            )}
          </span>
          {hintText ? (
            <span id={hintId} className={styles.hint()}>
              {hintText}
            </span>
          ) : null}
        </button>
      )}
      {entries.length > 0 ? (
        <ul className={styles.list()} aria-live="polite">
          {entries.map((entry) => (
            <li key={entry.id} className={styles.item()} data-status={entry.status}>
              {entry.preview ? (
                <img src={entry.preview} alt="" className={styles.thumb()} />
              ) : (
                <FileIcon className={styles.fileIcon()} />
              )}
              <div className={styles.body()}>
                <div className={styles.line()}>
                  <span className={styles.name()}>{entry.file.name}</span>
                  <span className={styles.size()}>{formatBytes(entry.file.size)}</span>
                </div>
                {entry.status === "uploading" ? (
                  <div
                    role="progressbar"
                    aria-label={`Uploading ${entry.file.name}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={entry.progress}
                    className={styles.progress()}
                  >
                    <div className={styles.bar()} style={{ width: `${entry.progress}%` }} />
                  </div>
                ) : null}
                {entry.error ? (
                  <p className={styles.error()}>
                    <ErrorIcon />
                    {entry.error}
                  </p>
                ) : null}
              </div>
              {entry.status === "done" ? (
                <span className={styles.done()}>
                  <DoneIcon />
                  <span className="sr-only">Uploaded</span>
                </span>
              ) : null}
              {entry.status !== "done" ? (
                <button
                  type="button"
                  className={styles.remove()}
                  aria-label={`Remove ${entry.file.name}`}
                  onClick={() => remove(entry)}
                >
                  <CloseIcon />
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
