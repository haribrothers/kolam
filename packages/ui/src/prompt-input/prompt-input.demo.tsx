"use client";

import { useEffect, useState } from "react";
import { GlobeIcon, ImageIcon, SearchIcon } from "../../demo/icons";
import { Attachment } from "../attachment";
import { DropdownMenuItem } from "../dropdown-menu";
import { PromptInput, type PromptInputProps } from ".";

const models = [
  { value: "standard", label: "Standard", description: "Fast answers for everyday questions" },
  { value: "deep", label: "Deep research", description: "Slower, reads more sources" },
];

const size = (bytes: number) =>
  bytes > 1_000_000 ? `${(bytes / 1_000_000).toFixed(1)} MB` : `${Math.ceil(bytes / 1000)} KB`;

export function PromptInputDemo(preview: Partial<PromptInputProps>) {
  const [files, setFiles] = useState<File[]>([]);
  const [status, setStatus] = useState<"ready" | "streaming">("ready");
  const [model, setModel] = useState("standard");
  const [sent, setSent] = useState("");

  // The reply in this demo "streams" for three seconds, unless it is stopped.
  useEffect(() => {
    if (status !== "streaming") return;
    const timer = setTimeout(() => setStatus("ready"), 3000);
    return () => clearTimeout(timer);
  }, [status]);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <PromptInput
        placeholder="Ask Acme Assistant anything"
        status={status}
        onStop={() => setStatus("ready")}
        onSubmit={({ text, files: added }) => {
          setSent(
            added.length > 0 ? `Sent "${text}" with ${added.length} file(s)` : `Sent "${text}"`,
          );
          setFiles([]);
          setStatus("streaming");
        }}
        onAttach={(added) => setFiles((list) => [...list, ...added])}
        files={files}
        attachments={files.map((file, index) => (
          <Attachment
            key={`${file.name}-${index}`}
            name={file.name}
            detail={size(file.size)}
            kind={file.type.startsWith("image/") ? "image" : "file"}
            onRemove={() => setFiles((list) => list.filter((item) => item !== file))}
          />
        ))}
        tools={
          <>
            <DropdownMenuItem icon={<SearchIcon />}>Search the docs</DropdownMenuItem>
            <DropdownMenuItem icon={<GlobeIcon />}>Search the web</DropdownMenuItem>
            <DropdownMenuItem icon={<ImageIcon />}>Make a picture</DropdownMenuItem>
          </>
        }
        models={models}
        model={model}
        onModelChange={setModel}
        {...preview}
      />
      <p className="caption text-muted-foreground" aria-live="polite">
        {status === "streaming" ? "Acme Assistant is replying…" : sent}
      </p>
    </div>
  );
}
