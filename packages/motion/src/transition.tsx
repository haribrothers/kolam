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

/** A route that takes longer than this to show skips the wipe, so the wipe never adds to a wait. */
export const kolamWipeWait = 3000;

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

/** A wipe waiting for its route to show: resolving it lets the transition play. */
interface Pending {
  /** Where the link goes. */
  href: string;
  resolve: () => void;
}

/** A link click the wipe can play over: a plain click on a link to another page of this site. */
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
   * `useLocation().pathname` in React Router. The wipe uncovers the new page once it changes.
   * Without it, the wipe watches the address after a link is followed.
   */
  routeKey?: string;
  children?: ReactNode;
}

/**
 * A page change with the kolam line: when a link to another page of the site is followed, a
 * panel in the foreground colour, the kolam line on it, crosses the page and uncovers the next
 * one in --duration-page (640 ms). It plays through the View Transitions API, which holds the old
 * page until the new one is ready; without it the panel covers the new page as it arrives and
 * slides away. With reduced motion the pages cross-fade in --duration-fast (120 ms). A route that
 * takes over 3 s to show skips the wipe. Wrap the layout that holds your pages in it.
 */
export function KolamWipe({ routeKey, children }: KolamWipeProps) {
  const panel = useRef<HTMLDivElement>(null);
  const pending = useRef<Pending | null>(null);
  const reduced = useReducedMotion();
  // Read by the click handler, which is added once.
  const settings = useRef({ reduced, watch: routeKey === undefined });
  settings.current = { reduced, watch: routeKey === undefined };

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
        // No view transitions: the panel covers the new page once it shows.
        if (settings.current.watch) {
          stopWatching();
          stopWatching = watchAddress(from, uncover, kolamWipeWait);
        }
        return;
      }
      // Hold the link back until the old page is captured, then follow it inside the transition.
      event.preventDefault();
      event.stopImmediatePropagation();
      const mode = settings.current.reduced ? "fade" : "wipe";
      let resolve = () => {};
      const shown = new Promise<void>((done) => {
        resolve = done;
      });
      pending.current = { href: anchor.href, resolve };
      let late = false;
      root.dataset.kolamWipeMode = mode;
      const transition = document.startViewTransition(async () => {
        if (mode === "wipe" && panel.current) panel.current.dataset.phase = "wipe";
        letThrough = true;
        anchor.click();
        letThrough = false;
        // The route key says when the new page shows; the address changing says so too, for a
        // page without one or a link that changes only the query.
        stopWatching();
        stopWatching = watchAddress(from, resolve, kolamWipeWait);
        let timer: ReturnType<typeof setTimeout> | undefined;
        await Promise.race([
          shown,
          new Promise<void>((done) => {
            timer = setTimeout(() => {
              late = true;
              done();
            }, kolamWipeWait);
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
        delete root.dataset.kolamWipeMode;
        if (panel.current?.dataset.phase === "wipe") panel.current.dataset.phase = "idle";
      });
    };

    // The panel rests again once it has slid away.
    const node = panel.current;
    const onAnimationEnd = (event: AnimationEvent) => {
      if (node && event.target === node) node.dataset.phase = "idle";
    };
    node?.addEventListener("animationend", onAnimationEnd);
    document.addEventListener("click", onClick, true);
    return () => {
      node?.removeEventListener("animationend", onAnimationEnd);
      document.removeEventListener("click", onClick, true);
      stopWatching();
      pending.current?.resolve();
    };
  }, []);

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
      {children}
      <div ref={panel} data-kolam-wipe="" data-phase="idle" aria-hidden="true" inert>
        <svg viewBox="0 0 32 32" aria-hidden="true">
          {kolamDots.map(([x, y]) => (
            <circle key={`${x} ${y}`} cx={x} cy={y} r={1.2} />
          ))}
          <path d={kolamLine} />
        </svg>
      </div>
    </>
  );
}
