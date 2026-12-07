"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@internal/ui/components/alert-dialog";
import { Button } from "@internal/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
} from "@internal/ui/components/dropdown-menu";
import { NativeSelect } from "@internal/ui/components/native-select";
import { Resizable, ResizableHandle, ResizablePanel } from "@internal/ui/components/resizable";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@internal/ui/components/tabs";
import { Toaster, toast } from "@internal/ui/components/toast";
import { Toggle } from "@internal/ui/components/toggle";
import { focusRing, touchHitArea } from "@internal/ui/system/control";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { KolamMark } from "@/components/site/icons";
import { useDarkMode } from "@/components/site/theme";
import { readPreviewSettings } from "@/lib/components/preview-settings";
import type { PlaygroundManifest } from "@/lib/playground/manifest";
import { previewFiles, previewResources } from "@/lib/playground/preview";
import { createRegistryClient } from "@/lib/playground/registry-client";
import {
  addItems,
  buildSandbox,
  editedItemFiles,
  type PlaygroundItem,
  type Primitives,
  primitivesOptions,
  resolveItems,
  type Sandbox,
  sandboxName,
  switchPrimitives,
  switchTheme,
} from "@/lib/playground/sandbox";
import {
  applyShared,
  decodeShared,
  encodeShared,
  shareDataFromHash,
  shareState,
  shareUrl,
} from "@/lib/playground/share";
import { stackBlitzProject } from "@/lib/playground/stackblitz";
import { deleteSavedSandbox, loadSavedSandbox, saveSandbox } from "@/lib/playground/storage";
import { CodeEditor } from "./code-editor";
import { FileTree } from "./file-tree";
import { PreviewPane, type PreviewWidth } from "./preview-pane";

/** How long typing must pause before the preview runs the change and the sandbox is saved. */
export const settleDelay = 500;

/** Below this width the playground shows the preview, with a "Code" toggle for the editor. */
const wideQuery = "(min-width: 1024px)";

function useWide(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const media = matchMedia(wideQuery);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => matchMedia(wideQuery).matches,
    () => true,
  );
}

/** Where the sandbox on screen came from, which decides what the footer says and when it saves. */
type Origin = "starter" | "saved" | "shared";

function clearHash() {
  if (window.location.hash) {
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
  }
}

const toolbarLabel = "flex items-center gap-1.5 text-muted-foreground text-sm";

export function Playground({ manifest }: { manifest: PlaygroundManifest }) {
  const registry = useMemo(
    () => createRegistryClient(manifest.registry, manifest.themesPath),
    [manifest.registry, manifest.themesPath],
  );
  const wide = useWide();
  const dark = useDarkMode();
  const [sandbox, setSandbox] = useState<Sandbox | null>(null);
  const [items, setItems] = useState<PlaygroundItem[]>([]);
  const [shown, setShown] = useState<Sandbox | null>(null);
  const [origin, setOrigin] = useState<Origin>("starter");
  const [saved, setSaved] = useState<"no" | "yes" | "failed">("no");
  const [failure, setFailure] = useState<string | null>(null);
  const [openFiles, setOpenFiles] = useState<string[]>(["App.tsx", "globals.css"]);
  const [active, setActive] = useState("App.tsx");
  const [width, setWidth] = useState<PreviewWidth>("desktop");
  const [codeShown, setCodeShown] = useState(false);
  const [pendingSwitch, setPendingSwitch] = useState<{ to: Primitives; edited: string[] } | null>(
    null,
  );
  const [resetOpen, setResetOpen] = useState(false);
  const [sharing, setSharing] = useState(false);

  const latest = useRef<Sandbox | null>(null);
  const originRef = useRef<Origin>("starter");
  const timer = useRef<number | undefined>(undefined);
  const stackBlitz = useRef<Promise<typeof import("@stackblitz/sdk")> | null>(null);

  const defaults = useCallback((): { primitives: Primitives; theme: string } => {
    // A new sandbox starts on the primitives and theme picked on the component pages.
    const settings = readPreviewSettings();
    const theme = manifest.themes.some((option) => option.id === settings.theme)
      ? settings.theme
      : (manifest.themes.find((option) => option.id === "kolam") ?? manifest.themes[0])?.id;
    return { primitives: settings.primitives, theme: theme ?? "kolam" };
  }, [manifest.themes]);

  const starter = useCallback(async () => {
    const { primitives, theme } = defaults();
    const [resolved, themeCss] = await Promise.all([
      resolveItems(manifest.starter, registry.item),
      registry.theme(theme),
    ]);
    return {
      items: resolved,
      sandbox: buildSandbox({ items: resolved, primitives, theme, themeCss }),
    };
  }, [defaults, manifest.starter, registry]);

  /** Shows a sandbox: the editor, the tree and the preview all switch to it at once. */
  const show = useCallback((next: Sandbox, nextItems: PlaygroundItem[], from: Origin) => {
    window.clearTimeout(timer.current);
    latest.current = next;
    originRef.current = from;
    setSandbox(next);
    setShown(next);
    setItems(nextItems);
    setOrigin(from);
    setOpenFiles(["App.tsx", "globals.css"]);
    setActive("App.tsx");
  }, []);

  const persist = useCallback(async (next: Sandbox) => {
    try {
      await saveSandbox(next);
      setSaved("yes");
    } catch {
      setSaved("failed");
    }
  }, []);

  /**
   * Takes a change. A shared sandbox becomes the person's own with their first change: it is then
   * saved, replacing the copy saved before, and the link leaves the address bar. Typing waits for a
   * pause; other changes run and save at once.
   */
  const commit = useCallback(
    (next: Sandbox, settle: boolean) => {
      latest.current = next;
      setSandbox(next);
      if (originRef.current === "shared") {
        originRef.current = "saved";
        setOrigin("saved");
        clearHash();
      } else if (originRef.current === "starter") {
        originRef.current = "saved";
        setOrigin("saved");
      }
      window.clearTimeout(timer.current);
      const flush = () => {
        const current = latest.current;
        if (!current) return;
        setShown(current);
        void persist(current);
      };
      if (settle) timer.current = window.setTimeout(flush, settleDelay);
      else flush();
    },
    [persist],
  );

  // Opens the sandbox in the link, else the one saved in this browser, else the starter.
  // Runs once, when the playground opens.
  useEffect(() => {
    let cancelled = false;
    stackBlitz.current = import("@stackblitz/sdk");
    void (async () => {
      const data = shareDataFromHash(window.location.hash);
      if (data !== null) {
        try {
          const shared = await decodeShared(data);
          if (!manifest.themes.some((theme) => theme.id === shared.t)) {
            throw new Error("Unknown theme");
          }
          const [resolved, themeCss] = await Promise.all([
            resolveItems(shared.i, registry.item),
            registry.theme(shared.t),
          ]);
          const baseline = buildSandbox({
            items: resolved,
            primitives: shared.p,
            theme: shared.t,
            themeCss,
          });
          if (!cancelled) show(applyShared(shared, baseline.files), resolved, "shared");
          return;
        } catch {
          clearHash();
          toast.error({
            title: "This link couldn't be read",
            description: "It may be cut short. The starter files are open instead.",
          });
        }
      }
      let stored: Sandbox | null = null;
      try {
        stored = await loadSavedSandbox();
      } catch {
        // No saved copy can be read; the starter opens.
      }
      if (stored) {
        const found = await Promise.allSettled(stored.items.map((name) => registry.item(name)));
        const resolved = found.flatMap((result) =>
          result.status === "fulfilled" ? [result.value] : [],
        );
        if (!cancelled) {
          show(stored, resolved, "saved");
          setSaved("yes");
        }
        return;
      }
      const fresh = await starter();
      if (!cancelled) show(fresh.sandbox, fresh.items, "starter");
    })().catch(() => {
      if (!cancelled)
        setFailure("The playground couldn't load its components. Reload to try again.");
    });
    return () => {
      cancelled = true;
      window.clearTimeout(timer.current);
    };
  }, []);

  const onEdit = useCallback(
    (file: string, content: string) => {
      const current = latest.current;
      if (!current || current.files[file] === content) return;
      commit({ ...current, files: { ...current.files, [file]: content } }, true);
    },
    [commit],
  );

  const openFile = useCallback((file: string) => {
    setOpenFiles((files) => (files.includes(file) ? files : [...files, file]));
    setActive(file);
  }, []);

  const applyPrimitives = (to: Primitives) => {
    const current = latest.current;
    if (!current) return;
    commit(switchPrimitives(current, items, to), false);
  };

  const choosePrimitives = (to: Primitives) => {
    const current = latest.current;
    if (!current || to === current.primitives) return;
    const edited = editedItemFiles(current, items);
    if (edited.length > 0) setPendingSwitch({ to, edited });
    else applyPrimitives(to);
  };

  const chooseTheme = async (theme: string) => {
    try {
      const themeCss = await registry.theme(theme);
      const current = latest.current;
      if (current) commit(switchTheme(current, theme, themeCss), false);
    } catch {
      toast.error({ title: "Couldn't load that theme", description: "Try again in a moment." });
    }
  };

  const addComponent = async (name: string) => {
    const current = latest.current;
    if (!current) return;
    try {
      const added = await resolveItems([name], registry.item, current.items);
      const now = latest.current ?? current;
      const next = addItems(now, added);
      const newFiles = Object.keys(next.files).filter((file) => !(file in now.files));
      setItems((known) => [
        ...known,
        ...added.filter((item) => !known.some((k) => k.name === item.name)),
      ]);
      commit(next, false);
      const title = added[0]?.title ?? name;
      const main = newFiles.find((file) => file.endsWith(`/${name}.tsx`)) ?? newFiles[0];
      if (main) openFile(main);
      toast.success({
        title: `Added ${title}`,
        description:
          newFiles.length > 1
            ? `${newFiles.length} files, with what it uses.`
            : newFiles.length === 1
              ? `${newFiles[0]}`
              : "Its files were already here.",
      });
    } catch {
      toast.error({ title: `Couldn't add ${name}`, description: "Try again in a moment." });
    }
  };

  const reset = async () => {
    window.clearTimeout(timer.current);
    try {
      await deleteSavedSandbox();
    } catch {
      // Nothing was saved, or storage is blocked: the starter opens either way.
    }
    clearHash();
    const fresh = await starter();
    show(fresh.sandbox, fresh.items, "starter");
    setSaved("no");
  };

  const openStackBlitz = async () => {
    const current = latest.current;
    if (!current) return;
    stackBlitz.current ??= import("@stackblitz/sdk");
    const sdk = (await stackBlitz.current).default;
    sdk.openProject(stackBlitzProject(current, items, manifest.versions), {
      newWindow: true,
      openFile: "App.tsx",
    });
  };

  const share = async () => {
    const current = latest.current;
    if (!current) return;
    setSharing(true);
    try {
      const themeCss = await registry.theme(current.theme);
      const baseline = buildSandbox({
        items,
        primitives: current.primitives,
        theme: current.theme,
        themeCss,
      });
      const encoded = await encodeShared(shareState(current, baseline.files));
      if (!encoded.fits) {
        toast.warning({
          title: "Too big to share as a link",
          description: "This sandbox is over 8 KB compressed. Open it in StackBlitz to share it.",
          action: { label: "Open in StackBlitz", onClick: () => void openStackBlitz() },
        });
        return;
      }
      const url = shareUrl(window.location.href, encoded.data);
      try {
        await navigator.clipboard.writeText(url);
        toast.success({
          title: "Link copied",
          description: "Anyone with the link sees these files. Nothing is stored on our servers.",
        });
      } catch {
        window.history.replaceState(null, "", url);
        toast.error({
          title: "Couldn't copy the link",
          description: "It's in the address bar now. Copy it from there.",
        });
      }
    } finally {
      setSharing(false);
    }
  };

  const files = useMemo(
    () =>
      shown
        ? previewFiles(shown, { items, versions: manifest.versions, mode: dark ? "dark" : "light" })
        : null,
    [shown, items, manifest.versions, dark],
  );
  const resources = useMemo(
    () => (shown ? previewResources(shown, manifest.versions) : []),
    [shown, manifest.versions],
  );
  const addable = useMemo(
    () => manifest.components.filter((component) => !sandbox?.items.includes(component.name)),
    [manifest.components, sandbox?.items],
  );

  const footer =
    saved === "failed"
      ? "Couldn't save in this browser"
      : origin === "shared"
        ? "Shared sandbox · your saved copy is kept until you edit"
        : saved === "yes"
          ? "Saved in this browser"
          : "Changes are saved in this browser";

  const primitivesSelect = (
    // biome-ignore lint/a11y/noLabelWithoutControl: the select inside is the labelled control
    <label className={toolbarLabel}>
      Primitives
      <NativeSelect
        size="sm"
        value={sandbox?.primitives ?? "base-ui"}
        onChange={(event) => choosePrimitives(event.target.value as Primitives)}
        disabled={!sandbox}
        className="w-28"
      >
        {primitivesOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </NativeSelect>
    </label>
  );
  const themeSelect = (
    // biome-ignore lint/a11y/noLabelWithoutControl: the select inside is the labelled control
    <label className={toolbarLabel}>
      Theme
      <NativeSelect
        size="sm"
        value={sandbox?.theme ?? "kolam"}
        onChange={(event) => void chooseTheme(event.target.value)}
        disabled={!sandbox}
        className="w-36"
      >
        {manifest.themes.map((theme) => (
          <option key={theme.id} value={theme.id}>
            {theme.name}
          </option>
        ))}
      </NativeSelect>
    </label>
  );

  const editor =
    sandbox && active in sandbox.files ? (
      <CodeEditor path={active} content={sandbox.files[active] ?? ""} onChange={onEdit} />
    ) : null;

  const editorPane = (
    <section aria-label="Code editor" className="flex size-full min-h-0 flex-col bg-code-surface">
      <Tabs
        value={active}
        onValueChange={setActive}
        size="sm"
        className="flex min-h-0 flex-1 flex-col gap-0"
      >
        <div className="flex h-9 shrink-0 items-stretch border-code-text/10 border-b">
          <TabsList aria-label="Open files" className="h-full gap-0">
            {openFiles.map((file) => (
              <TabsTab
                key={file}
                value={file}
                className="h-9 rounded-none border-code-text/10 border-e px-3.5 font-mono font-normal text-code-comment text-xs hover:text-code-text aria-selected:bg-code-text/10 aria-selected:text-code-text"
              >
                {file.split("/").at(-1)}
              </TabsTab>
            ))}
          </TabsList>
        </div>
        {/* One panel, the open file's: the editor inside it stays the same as tabs change. */}
        <TabsPanel value={active} focusable={false} className="min-h-0 flex-1 rounded-none">
          {editor}
        </TabsPanel>
      </Tabs>
    </section>
  );

  const previewPane = files ? (
    <PreviewPane
      files={files}
      resources={resources}
      width={width}
      onWidthChange={setWidth}
      showWidths={wide}
    />
  ) : (
    <div className="flex size-full items-center justify-center bg-backdrop-sample text-muted-foreground text-sm">
      Loading the sandbox…
    </div>
  );

  const fileTree = sandbox ? (
    <FileTree
      files={sandbox.files}
      active={active}
      onOpen={openFile}
      addable={addable}
      onAdd={addComponent}
      className="size-full overflow-auto"
    />
  ) : null;

  return (
    <div className="flex h-dvh flex-col bg-background text-foreground">
      <header className="flex h-13 shrink-0 items-center gap-3 border-border border-b ps-4 pe-3">
        <Link
          href="/"
          aria-label="Kolam home"
          className={`relative rounded-badge ${focusRing} ${touchHitArea}`}
        >
          <KolamMark className="size-5.5" />
        </Link>
        <h1 className="flex min-w-0 items-baseline gap-2 text-sm">
          <span className="font-semibold">Playground</span>
          <span className="truncate text-muted-foreground max-sm:hidden">/ {sandboxName}</span>
        </h1>
        <div className="ms-auto flex items-center gap-2">
          {wide ? (
            <>
              {primitivesSelect}
              {themeSelect}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setResetOpen(true)}
                disabled={!sandbox}
              >
                Reset
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void openStackBlitz()}
                disabled={!sandbox}
              >
                Open in StackBlitz
              </Button>
            </>
          ) : (
            <Toggle
              variant="outline"
              size="sm"
              pressed={codeShown}
              onPressedChange={setCodeShown}
              disabled={!sandbox}
            >
              Code
            </Toggle>
          )}
          <Button size="sm" onClick={() => void share()} loading={sharing} disabled={!sandbox}>
            Share link
          </Button>
          {wide ? null : (
            <DropdownMenu
              align="end"
              trigger={
                <Button variant="outline" size="sm" disabled={!sandbox}>
                  More
                </Button>
              }
            >
              <DropdownMenuRadioGroup
                label="Primitives"
                value={sandbox?.primitives ?? "base-ui"}
                onValueChange={(value: string) => choosePrimitives(value as Primitives)}
              >
                {primitivesOptions.map((option) => (
                  <DropdownMenuRadioItem key={option.value} value={option.value}>
                    {option.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup
                label="Theme"
                value={sandbox?.theme ?? "kolam"}
                onValueChange={(value: string) => void chooseTheme(value)}
              >
                {manifest.themes.map((theme) => (
                  <DropdownMenuRadioItem key={theme.id} value={theme.id}>
                    {theme.name}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => void openStackBlitz()}>
                Open in StackBlitz
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setResetOpen(true)}>Reset</DropdownMenuItem>
            </DropdownMenu>
          )}
        </div>
      </header>

      <main className="min-h-0 flex-1">
        {failure ? (
          <p role="alert" className="p-6 text-sm">
            {failure}
          </p>
        ) : wide ? (
          <Resizable direction="horizontal" autoSaveId="playground">
            <ResizablePanel defaultSize={16} minSize={10} maxSize={30} collapsible>
              <div className="size-full bg-surface">{fileTree}</div>
            </ResizablePanel>
            <ResizableHandle aria-label="Resize files" />
            <ResizablePanel defaultSize={42} minSize={20}>
              {editorPane}
            </ResizablePanel>
            <ResizableHandle aria-label="Resize editor and preview" />
            <ResizablePanel defaultSize={42} minSize={20}>
              {previewPane}
            </ResizablePanel>
          </Resizable>
        ) : (
          <div className="relative size-full">
            {/* The preview stays mounted under the code, so the sandbox keeps running. */}
            <div className={codeShown ? "invisible absolute inset-0" : "size-full"}>
              {previewPane}
            </div>
            {codeShown ? (
              <div className="absolute inset-0 flex flex-col bg-code-surface">
                {sandbox ? (
                  // biome-ignore lint/a11y/noLabelWithoutControl: the select inside is the labelled control
                  <label className="flex shrink-0 items-center gap-2 border-code-text/10 border-b bg-background px-3 py-2 text-muted-foreground text-sm">
                    File
                    <NativeSelect
                      size="sm"
                      value={active}
                      onChange={(event) => openFile(event.target.value)}
                      className="min-w-0 flex-1"
                    >
                      {Object.keys(sandbox.files)
                        .sort()
                        .map((file) => (
                          <option key={file} value={file}>
                            {file}
                          </option>
                        ))}
                    </NativeSelect>
                  </label>
                ) : null}
                <div className="min-h-0 flex-1">{editor}</div>
              </div>
            ) : null}
          </div>
        )}
      </main>

      <footer className="flex h-7 shrink-0 items-center gap-4 overflow-hidden border-border border-t px-4 text-muted-foreground text-xs">
        <span data-testid="save-status" className="truncate">
          {footer}
        </span>
        <span className="shrink-0">Vite + React 19 · Tailwind CSS 4</span>
      </footer>

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen} destructive onConfirm={reset}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset the sandbox?</AlertDialogTitle>
            <AlertDialogDescription>
              Your files go back to the starter, and the copy saved in this browser is deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel />
            <AlertDialogAction>Reset</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={pendingSwitch !== null}
        onOpenChange={(open) => {
          if (!open) setPendingSwitch(null);
        }}
        destructive
        onConfirm={() => {
          if (pendingSwitch) applyPrimitives(pendingSwitch.to);
          setPendingSwitch(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Switch to {pendingSwitch?.to === "radix" ? "Radix" : "Base UI"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingSwitch && pendingSwitch.edited.length === 1
                ? `You edited ${pendingSwitch.edited[0]}. It will be replaced with its ${pendingSwitch.to === "radix" ? "Radix" : "Base UI"} version and your changes to it are lost.`
                : `You edited ${pendingSwitch?.edited.join(", ")}. They will be replaced with their ${pendingSwitch?.to === "radix" ? "Radix" : "Base UI"} versions and your changes to them are lost.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel />
            <AlertDialogAction>Replace files</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Toaster position="bottom-right" />
    </div>
  );
}
