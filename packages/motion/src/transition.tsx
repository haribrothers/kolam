import { type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import { useReducedMotion } from "./config";

/** The kolam loop and its petals, one line round five pulli dots, on a 32 × 32 grid. */
const kolamLine =
  "M16 3Q29 3 29 16Q29 29 16 29Q3 29 3 16Q3 3 16 3Q16 16 29 16Q16 16 16 29Q16 16 3 16Q16 16 16 3";
const kolamDots = [
  [9, 9],
  [23, 9],
  [16, 16],
  [9, 23],
  [23, 23],
] as const;

/** A route that takes longer than this to show skips the transition, so it never adds to a wait. */
export const pageTransitionWait = 3000;

/** The same wait, by the name it had when the kolam wipe was the only page change. */
export const kolamWipeWait = pageTransitionWait;

/**
 * The wipe's styles, added to the page once. During a view transition the panel is its own layer
 * (`kolam-wipe`): it crosses the old page, rests over the middle, then leaves over the new page,
 * which shows from halfway. With reduced motion the pages cross-fade at --duration-fast. Without
 * view transitions the panel covers the new page as it arrives and slides away.
 */
const wipeStyles = `
[data-kolam-wipe]{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:var(--foreground);pointer-events:none;visibility:hidden;translate:101% 0}
[data-kolam-wipe] svg{width:72px;height:72px;overflow:visible}
[data-kolam-wipe] circle{fill:var(--background)}
[data-kolam-wipe] path{fill:none;stroke:var(--accent);stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
[data-kolam-wipe][data-phase="wipe"]{visibility:visible;view-transition-name:kolam-wipe}
[data-kolam-wipe][data-phase="uncover"]{visibility:visible;animation:kolam-wipe-uncover calc(var(--duration-page)/2) var(--ease-in-out) both}
::view-transition-group(kolam-wipe){animation:kolam-wipe-pass var(--duration-page) var(--ease-in-out) both}
::view-transition-old(kolam-wipe),::view-transition-new(kolam-wipe){animation:none}
:root[data-kolam-wipe-mode="wipe"]::view-transition-old(root){animation:none}
:root[data-kolam-wipe-mode="wipe"]::view-transition-new(root){animation:kolam-wipe-show var(--duration-page) linear both}
:root[data-kolam-wipe-mode="fade"]::view-transition-old(root),:root[data-kolam-wipe-mode="fade"]::view-transition-new(root){animation-duration:var(--duration-fast)}
@keyframes kolam-wipe-pass{0%{transform:translateX(-101%)}45%,55%{transform:translateX(0)}100%{transform:translateX(101%)}}
@keyframes kolam-wipe-show{0%,50%{opacity:0}50.1%,100%{opacity:1}}
@keyframes kolam-wipe-uncover{from{translate:0 0}to{translate:101% 0}}
`;

/**
 * The other styles, added to the page only where one of them is used. Each plays on the browser's
 * own pictures of the two pages, the old one below and the new one on top, so nothing in the page
 * is laid out or painted twice. --kolam-page-way is 1 where lines run left to right and -1 where
 * they run right to left; --kolam-page-x, -y and -r are the point an iris opens from and the
 * distance from it to the farthest corner. With reduced motion none of this applies: the mode is
 * `fade` in the wipe's styles.
 */
const pageStyles = `
:root[data-kolam-page]::view-transition{background:var(--background)}
:root[data-kolam-page]::view-transition-old(root),:root[data-kolam-page]::view-transition-new(root){mix-blend-mode:normal;animation-duration:var(--duration-page);animation-timing-function:var(--ease-in-out);animation-fill-mode:both}
:root[data-kolam-page="fade"]::view-transition-old(root){animation-name:kolam-page-fade-out}
:root[data-kolam-page="fade"]::view-transition-new(root){animation-name:kolam-page-fade-in}
:root[data-kolam-page="slide"]::view-transition-old(root){animation-name:kolam-page-slide-out}
:root[data-kolam-page="slide"]::view-transition-new(root){animation-name:kolam-page-slide-in}
:root[data-kolam-page="wipe"]::view-transition-old(root){animation-name:kolam-page-drift}
:root[data-kolam-page="wipe"]::view-transition-new(root){animation-name:kolam-page-wipe}
:root[data-kolam-page="wipe"][data-kolam-page-way="rtl"]::view-transition-new(root){animation-name:kolam-page-wipe-rtl}
:root[data-kolam-page="iris"]::view-transition-old(root){animation-name:kolam-page-dim}
:root[data-kolam-page="iris"]::view-transition-new(root){animation-name:kolam-page-iris}
@keyframes kolam-page-fade-out{to{opacity:0}}
@keyframes kolam-page-fade-in{from{opacity:0}}
@keyframes kolam-page-slide-out{from{transform:none;opacity:1}to{transform:translateX(calc(var(--kolam-page-way)*-28%));opacity:.4}}
@keyframes kolam-page-slide-in{from{transform:translateX(calc(var(--kolam-page-way)*100%))}to{transform:none}}
@keyframes kolam-page-drift{from{transform:none}to{transform:translateX(calc(var(--kolam-page-way)*6%))}}
@keyframes kolam-page-wipe{from{clip-path:polygon(0 0,0 0,-18% 100%,-18% 100%)}to{clip-path:polygon(0 0,118% 0,100% 100%,-18% 100%)}}
@keyframes kolam-page-wipe-rtl{from{clip-path:polygon(100% 0,100% 0,118% 100%,118% 100%)}to{clip-path:polygon(100% 0,-18% 0,0 100%,118% 100%)}}
@keyframes kolam-page-dim{from{opacity:1}to{opacity:.55}}
@keyframes kolam-page-iris{from{clip-path:circle(0 at var(--kolam-page-x) var(--kolam-page-y))}to{clip-path:circle(var(--kolam-page-r) at var(--kolam-page-x) var(--kolam-page-y))}}
`;

/** The variables an iris and the direction are read from, taken off again when the change ends. */
const placeVars = ["--kolam-page-way", "--kolam-page-x", "--kolam-page-y", "--kolam-page-r"];

/** Says where the change starts: the way the page reads, and the middle of the link followed. */
function placeChange(root: HTMLElement, link: HTMLElement) {
  const box = link.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const rtl = getComputedStyle(root).direction === "rtl";
  root.dataset.kolamPageWay = rtl ? "rtl" : "ltr";
  const values = [rtl ? "-1" : "1", `${x}px`, `${y}px`, `${Math.ceil(far)}px`];
  placeVars.forEach((name, index) => {
    root.style.setProperty(name, values[index] ?? "");
  });
}

/** Takes the change's marks off the page. */
function clearChange(root: HTMLElement) {
  delete root.dataset.kolamWipeMode;
  delete root.dataset.kolamPage;
  delete root.dataset.kolamPageWay;
  for (const name of placeVars) root.style.removeProperty(name);
}

/** A page change waiting for its route to show: resolving it lets the transition play. */
interface Pending {
  /** Where the link goes. */
  href: string;
  resolve: () => void;
}

/** A link click a page change can play over: a plain click on a link to another page of this site. */
function wipeableLink(event: MouseEvent): HTMLAnchorElement | null {
  if (event.defaultPrevented || event.button !== 0) return null;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const anchor = (event.target as Element | null)?.closest?.("a[href]");
  if (!(anchor instanceof HTMLAnchorElement)) return null;
  if ((anchor.target && anchor.target !== "_self") || anchor.hasAttribute("download")) return null;
  const url = new URL(anchor.href, location.href);
  if (url.origin !== location.origin) return null;
  // The same page, or a jump within it.
  if (url.pathname === location.pathname && url.search === location.search) return null;
  return anchor;
}

/** Calls `onChange` once the address is no longer `from`, checking until `wait` ms have passed. */
function watchAddress(from: string, onChange: () => void, wait: number): () => void {
  const started = Date.now();
  let timer: ReturnType<typeof setTimeout>;
  const check = () => {
    if (location.href !== from) onChange();
    else if (Date.now() - started < wait) timer = setTimeout(check, 16);
  };
  timer = setTimeout(check, 0);
  return () => clearTimeout(timer);
}

export interface KolamWipeProps {
  /**
   * The route on show, such as the pathname: `usePathname()` in the Next.js App Router or
   * `useLocation().pathname` in React Router. The new page shows once it changes. Without it, the
   * address is watched after a link is followed.
   */
  routeKey?: string;
  children?: ReactNode;
}

/**
 * How one page gives way to the next: `fade`, `slide` in the direction the page reads, `wipe` with
 * a slanted edge, `iris` opening from the link followed, or `kolam`, the panel with the kolam line.
 */
export type PageTransitionStyle = "fade" | "slide" | "wipe" | "iris" | "kolam";

export interface PageTransitionProps extends KolamWipeProps {
  /**
   * How one page gives way to the next.
   * @default "fade"
   */
  style?: PageTransitionStyle;
}

/**
 * A page change with a transition: when a link to another page of the site is followed, the old page
 * gives way to the new one in --duration-page (640 ms), in one of five styles. It plays through the
 * View Transitions API, which holds the old page until the new one is ready; without it the pages
 * switch, with nothing in between (`kolam` slides its panel off the new page instead). With reduced
 * motion every style is a fade in --duration-fast (120 ms). A route that takes over 3 s to show
 * skips the transition. Wrap the layout that holds your pages in it.
 */
export function PageTransition({ style = "fade", routeKey, children }: PageTransitionProps) {
  const panel = useRef<HTMLDivElement>(null);
  const pending = useRef<Pending | null>(null);
  const reduced = useReducedMotion();
  // Read by the click handler, which is added once.
  const settings = useRef({ style, reduced, watch: routeKey === undefined });
  settings.current = { style, reduced, watch: routeKey === undefined };

  /** The panel covers the page at once and slides away: the wipe's second half, on its own. */
  const uncover = () => {
    const node = panel.current;
    if (!node || settings.current.reduced) return;
    node.dataset.phase = "idle";
    // Starting the animation again from its first frame.
    void node.offsetWidth;
    node.dataset.phase = "uncover";
  };

  // `uncover` reads only refs.
  // biome-ignore lint/correctness/useExhaustiveDependencies: added once for the page.
  useEffect(() => {
    const root = document.documentElement;
    let letThrough = false;
    let stopWatching = () => {};

    const onClick = (event: MouseEvent) => {
      if (letThrough) {
        letThrough = false;
        return;
      }
      const anchor = wipeableLink(event);
      if (!anchor || pending.current) return;
      const from = location.href;
      if (typeof document.startViewTransition !== "function") {
        // No view transitions: the pages just switch, and the kolam panel, if it is the style,
        // covers the new one once it shows.
        if (settings.current.watch && settings.current.style === "kolam") {
          stopWatching();
          stopWatching = watchAddress(from, uncover, pageTransitionWait);
        }
        return;
      }
      // Hold the link back until the old page is captured, then follow it inside the transition.
      event.preventDefault();
      event.stopImmediatePropagation();
      const { style: chosen, reduced: still } = settings.current;
      const wipes = chosen === "kolam" && !still;
      let resolve = () => {};
      const shown = new Promise<void>((done) => {
        resolve = done;
      });
      pending.current = { href: anchor.href, resolve };
      let late = false;
      if (still) root.dataset.kolamWipeMode = "fade";
      else if (wipes) root.dataset.kolamWipeMode = "wipe";
      else {
        root.dataset.kolamPage = chosen;
        placeChange(root, anchor);
      }
      const transition = document.startViewTransition(async () => {
        if (wipes && panel.current) panel.current.dataset.phase = "wipe";
        letThrough = true;
        anchor.click();
        letThrough = false;
        // The route key says when the new page shows; the address changing says so too, for a
        // page without one or a link that changes only the query.
        stopWatching();
        stopWatching = watchAddress(from, resolve, pageTransitionWait);
        let timer: ReturnType<typeof setTimeout> | undefined;
        await Promise.race([
          shown,
          new Promise<void>((done) => {
            timer = setTimeout(() => {
              late = true;
              done();
            }, pageTransitionWait);
          }),
        ]);
        clearTimeout(timer);
      });
      transition.ready.then(
        () => {
          if (late) transition.skipTransition();
        },
        () => {},
      );
      transition.finished.finally(() => {
        pending.current = null;
        clearChange(root);
        if (panel.current?.dataset.phase === "wipe") panel.current.dataset.phase = "idle";
      });
    };

    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      stopWatching();
      pending.current?.resolve();
    };
  }, []);

  // The panel rests again once it has slid away. It is in the page only for the kolam style.
  const kolam = style === "kolam";
  useEffect(() => {
    const node = panel.current;
    if (!kolam || !node) return;
    const onAnimationEnd = (event: AnimationEvent) => {
      if (event.target === node) node.dataset.phase = "idle";
    };
    node.addEventListener("animationend", onAnimationEnd);
    return () => node.removeEventListener("animationend", onAnimationEnd);
  }, [kolam]);

  // A new route: let a waiting transition play, or, when none is waiting (the browser has no view
  // transitions, or the route changed without a link), uncover the new page.
  const shownRoute = useRef(routeKey);
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the route changes.
  useLayoutEffect(() => {
    if (routeKey === shownRoute.current) return;
    shownRoute.current = routeKey;
    if (pending.current) pending.current.resolve();
    else uncover();
  }, [routeKey]);

  return (
    <>
      <style href="kolam-wipe" precedence="kolam">
        {wipeStyles}
      </style>
      {kolam ? null : (
        <style href="kolam-page" precedence="kolam">
          {pageStyles}
        </style>
      )}
      {children}
      {kolam ? (
        <div ref={panel} data-kolam-wipe="" data-phase="idle" aria-hidden="true" inert>
          <svg viewBox="0 0 32 32" aria-hidden="true">
            {kolamDots.map(([x, y]) => (
              <circle key={`${x} ${y}`} cx={x} cy={y} r={1.2} />
            ))}
            <path d={kolamLine} />
          </svg>
        </div>
      ) : null}
    </>
  );
}

/**
 * The page change with the kolam line, the same as `<PageTransition style="kolam">`: a panel in the
 * foreground colour, the kolam line on it, crosses the page and uncovers the next one.
 */
export function KolamWipe(props: KolamWipeProps) {
  return <PageTransition {...props} style="kolam" />;
}
