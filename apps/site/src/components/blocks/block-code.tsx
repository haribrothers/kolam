"use client";

import { Button } from "@internal/ui/components/button";
import { SegmentedControl } from "@internal/ui/components/segmented-control";
import { Skeleton } from "@internal/ui/components/skeleton";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@internal/ui/components/tabs";
import { useEffect, useState, useSyncExternalStore } from "react";
import { CodeBlock } from "@/components/docs/code-block";
import { type BlockCode, fileLanguage } from "@/lib/gallery";
import { loadBlockCode } from "@/lib/gallery-code";

/** Whether the file list has room beside the code: from 768 px. */
function useWide(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(min-width: 768px)");
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(min-width: 768px)").matches,
    () => true,
  );
}

/**
 * A block's files: the list beside the chosen one, or above it on a narrow screen. A block with
 * its own files for Radix switches between the two sets.
 */
function Files({ code }: { code: BlockCode }) {
  const wide = useWide();
  const [primitives, setPrimitives] = useState("base-ui");
  const [chosen, setChosen] = useState<string>();
  const files = primitives === "radix" && code.radix ? code.radix : code.files;
  // The same file stays open in the other set when it has one of that name.
  const open = files.find((file) => file.path === chosen) ?? files[0];
  if (!open) return null;
  return (
    <Tabs
      orientation={wide ? "vertical" : "horizontal"}
      size="sm"
      value={open.path}
      onValueChange={setChosen}
      className="items-stretch gap-0"
    >
      <div className="flex min-w-0 shrink-0 flex-col gap-3 p-3 md:w-52">
        {code.radix ? (
          <SegmentedControl
            aria-label="Primitives"
            size="sm"
            fullWidth
            value={primitives}
            onValueChange={setPrimitives}
            options={[
              { value: "base-ui", label: "Base UI" },
              { value: "radix", label: "Radix" },
            ]}
          />
        ) : null}
        <TabsList aria-label="Files">
          {files.map((file) => (
            <TabsTab key={file.path} value={file.path} className="font-mono text-xs">
              {file.path}
            </TabsTab>
          ))}
        </TabsList>
      </div>
      {files.map((file) => (
        <TabsPanel
          key={file.path}
          value={file.path}
          focusable={false}
          className="rounded-none bg-code-surface"
        >
          {file.picture ? (
            <img
              src={file.picture}
              alt={file.path}
              loading="lazy"
              className="mx-auto max-h-120 max-w-full p-4"
            />
          ) : (
            <CodeBlock
              code={file.code}
              language={fileLanguage(file.path)}
              title={file.path}
              lineNumbers
              collapseAfter={false}
              fill
            />
          )}
        </TabsPanel>
      ))}
    </Tabs>
  );
}

/** Every file of a block as `kolam add` installs it, loaded when the code is first opened. */
export function BlockCodeView({ name }: { name: string }) {
  const [code, setCode] = useState<BlockCode>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    setFailed(false);
    loadBlockCode(name).then(
      (loaded) => {
        if (current) setCode(loaded);
      },
      () => {
        if (current) setFailed(true);
      },
    );
    return () => {
      current = false;
    };
  }, [name, attempt]);

  if (code) return <Files code={code} />;
  if (!failed) {
    return (
      <div aria-busy="true" className="h-100">
        <Skeleton shape="rect" className="h-full rounded-none" />
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
      <p role="alert" className="text-muted-foreground text-sm">
        The code didn’t load. Check your connection and try again.
      </p>
      <Button variant="outline" onClick={() => setAttempt((count) => count + 1)}>
        Try again
      </Button>
    </div>
  );
}
