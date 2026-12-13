"use client";

import {
  type ComponentType,
  type CSSProperties,
  type LazyExoticComponent,
  lazy,
  memo,
  type RefObject,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

/** A gallery block, loaded on demand so its code isn't part of the page's first scripts. */
export type BlockLoader = () => Promise<ComponentType<{ className?: string }> | ComponentType>;

/** A block's height in px below 640 px wide, from 640 px and from 1280 px. */
export type PlaceholderHeights = readonly [phone: number, mid: number, wide: number];

/** A placeholder's heights as the custom properties `placeholderHeight` reads. */
export const placeholderSizes = ([phone, mid, wide]: PlaceholderHeights) =>
  ({
    "--placeholder-phone": `${phone / 16}rem`,
    "--placeholder-mid": `${mid / 16}rem`,
    "--placeholder-wide": `${wide / 16}rem`,
  }) as CSSProperties;

/** Sets a placeholder's height from `placeholderSizes` at each width. */
export const placeholderHeight =
  "h-(--placeholder-phone) sm:h-(--placeholder-mid) xl:h-(--placeholder-wide)";

/** How far outside the window a preview starts loading, so it is live before it is seen. */
const approach = "600px 0px";

interface Gate {
  promise: Promise<void>;
  open: () => void;
  opened: boolean;
}

/** Each block's gate: it opens once, the first time its preview nears the window or is used. */
const gates = new Map<string, Gate>();

function gateFor(name: string): Gate {
  let gate = gates.get(name);
  if (!gate) {
    let open = () => {};
    const promise = new Promise<void>((resolve) => {
      open = resolve;
    });
    const created: Gate = {
      promise,
      opened: false,
      open: () => {
        created.opened = true;
        open();
      },
    };
    gate = created;
    gates.set(name, gate);
  }
  return gate;
}

const blocks = new Map<string, LazyExoticComponent<ComponentType<{ className?: string }>>>();

/**
 * The block as a lazy component. On the server it renders at once, for the static preview; in the
 * browser it waits for its gate, so a server-rendered preview stays as served (not hydrated) until
 * the preview nears the window.
 */
function lazyBlock(name: string, load: BlockLoader) {
  let block = blocks.get(name);
  if (!block) {
    block = lazy(async () => {
      if (typeof window !== "undefined") await gateFor(name).promise;
      // A block that takes no class names ignores the prop.
      return { default: (await load()) as ComponentType<{ className?: string }> };
    });
    blocks.set(name, block);
  }
  return block;
}

/** Marks the preview live once its block has rendered in the browser. */
function LiveMark({ target }: { target: RefObject<HTMLDivElement | null> }) {
  useEffect(() => {
    target.current?.setAttribute("data-live", "");
  }, [target]);
  return null;
}

/** Whether the address names this example: `#<example-name>`. */
const addressed = (name: string) => decodeURIComponent(window.location.hash.slice(1)) === name;

export interface LazyPreviewProps {
  /** The block's registry name, which is also its card's anchor. */
  name: string;
  load: BlockLoader;
  /**
   * Whether the page is served with the block rendered as its static preview. Without it the page
   * holds `placeholder` until the block loads.
   */
  serverRendered: boolean;
  /** What stands in for the block before it loads: the same size, without its markup. */
  placeholder: ComponentType<{ name: string }>;
  /** The block's own class names. */
  className?: string;
  /** The class names of the frame around the block, which is watched for nearing the window. */
  frameClassName?: string;
}

/**
 * A gallery block that becomes live only when it is near the window, when the address names its
 * example, or when focus or a pointer enters its card. Until then its server-rendered static
 * preview (or placeholder) stays as served and its code isn't loaded.
 */
export const LazyPreview = memo(function LazyPreview({
  name,
  load,
  serverRendered,
  placeholder: Placeholder,
  className,
  frameClassName,
}: LazyPreviewProps) {
  const root = useRef<HTMLDivElement>(null);
  // A server-rendered preview keeps the same tree from hydration on; a placeholder switches to
  // the block once the gate opens.
  const [started, setStarted] = useState(serverRendered);
  const Block = lazyBlock(name, load);
  // The same element on every render, so a render of this component never disturbs a preview
  // that is waiting to hydrate.
  const live = useMemo(
    () => (
      <Suspense fallback={<Placeholder name={name} />}>
        <Block className={className} />
        <LiveMark target={root} />
      </Suspense>
    ),
    [Block, Placeholder, name, className],
  );

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const gate = gateFor(name);
    const open = () => {
      if (!gate.opened) gate.open();
      if (!serverRendered) setStarted(true);
    };
    if (gate.opened || addressed(name)) {
      open();
      return;
    }
    const card = element.closest("article") ?? element;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) finish();
      },
      { rootMargin: approach },
    );
    const onHash = () => {
      if (addressed(name)) finish();
    };
    function finish() {
      open();
      observer.disconnect();
      card.removeEventListener("focusin", finish);
      card.removeEventListener("pointerdown", finish);
      window.removeEventListener("hashchange", onHash);
    }
    observer.observe(element);
    // Native listeners: React doesn't see events inside a preview that hasn't hydrated yet.
    card.addEventListener("focusin", finish);
    card.addEventListener("pointerdown", finish);
    window.addEventListener("hashchange", onHash);
    return () => {
      observer.disconnect();
      card.removeEventListener("focusin", finish);
      card.removeEventListener("pointerdown", finish);
      window.removeEventListener("hashchange", onHash);
    };
  }, [name, serverRendered]);

  return (
    <div ref={root} data-slot="lazy-preview" className={frameClassName}>
      {started ? live : <Placeholder name={name} />}
    </div>
  );
});
