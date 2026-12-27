import type { ContextItem } from "./sample-data";

/** What people call each kind of file, by the end of its name. */
const typeNames: Record<string, string> = {
  css: "CSS",
  csv: "CSV",
  html: "HTML",
  js: "JavaScript",
  json: "JSON",
  jsx: "JavaScript",
  md: "Markdown",
  pdf: "PDF",
  py: "Python",
  ts: "TypeScript",
  tsx: "TypeScript",
  txt: "Text",
};

/** "3 KB", "2.4 MB". */
export function sizeText(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${Number((bytes / 1024 / 1024).toFixed(1))} MB`;
}

/** Why a file can't be attached, or nothing when it can. */
export function fileProblem(file: File, maxSize: number): string | undefined {
  if (file.size === 0) return "Empty file";
  if (file.size > maxSize) return `Over ${sizeText(maxSize)}`;
  return undefined;
}

let added = 0;

/** An attached or pasted file as something in the prompt. */
export function toContextItem(file: File, error?: string): ContextItem {
  const ending = file.name.includes(".") ? (file.name.split(".").pop() ?? "").toLowerCase() : "";
  const type = typeNames[ending] ?? (ending ? ending.toUpperCase() : "File");
  added++;
  return {
    id: `file-${added}`,
    name: file.name || "Pasted file",
    detail: `${type} · ${sizeText(file.size)}`,
    kind: file.type.startsWith("image/") ? "image" : "file",
    file,
    ...(error ? { error } : {}),
  };
}
