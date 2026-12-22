import {
  Component,
  type ComponentPropsWithoutRef,
  type ElementType,
  type ReactNode,
  useLayoutEffect,
  useRef,
} from "react";
import { useReducedMotion } from "./config";
import { loadMotion, type Playback, readSpring } from "./javascript";

/** Where something is on the page, and how round its corners are. */
interface Place {
  left: number;
  top: number;
  width: number;
  height: number;
  radius: number;
}

const placeOf = (node: Element): Place => {
  const { left, top, width, height } = node.getBoundingClientRect();
  const radius = Number.parseFloat(getComputedStyle(node).borderTopLeftRadius) || 0;
  return { left, top, width, height, radius };
};

const reducedAt = (node: Element, reduced: boolean) =>
  reduced || node.closest('[data-reduced-motion="always"]') !== null;

/** How a shared element takes part. */
export interface SharedLayoutOptions {
  /** Which part stays in place while the shape changes: the middle of a picture, or a card's top. */
  anchor?: "center" | "top";
  /** With reduced motion nothing moves; what holds the element fades as it does by itself. */
  reduced?: boolean;
}

/** One element that shares an id. */
interface Member {
  node: HTMLElement;
  options: SharedLayoutOptions;
  /** Its dialog has started to close, so its move back has started too. */
  closing: boolean;
  watch?: MutationObserver;
}
/** The elements that share an id, the first one on the page first. */
interface Shared {
  members: Member[];
  /** What was on the page when they were last looked at. */
  known: Member[];
  left: { member: Member; place: Place }[];
  waiting: boolean;
  move?: Playback & { now: Place };
}
const layouts = new Map<string, Shared>();

/** A picture of an element as it looks now, with nothing in it that can be reached or named. */
function pictureOf(node: HTMLElement, width: number, height: number): HTMLElement {
  const picture = node.cloneNode(true) as HTMLElement;
  for (const one of [picture, ...picture.querySelectorAll("[id],[name]")]) {
    one.removeAttribute("id");
    one.removeAttribute("name");
  }
  picture.style.cssText += `;position:absolute;inset:0 auto auto 0;width:${width}px;height:${height}px;max-width:none;max-height:none;margin:0;opacity:1;transform-origin:0 0;translate:none;scale:none;transition:none;animation:none;box-shadow:none`;
  return picture;
}

/**
 * Moves and resizes one element into another on `--spring-gentle`. A picture of both travels above
 * the page and any dialog, the first fading into the second, with transforms alone; the real
 * element shows once the picture has landed on it.
 */
function moveInto(
  from: HTMLElement,
  start: Place,
  to: HTMLElement,
  anchor: SharedLayoutOptions["anchor"],
  done: () => void,
): Shared["move"] {
  const end = placeOf(to);
  const spring = readSpring(to, "--spring-gentle");
  if (!spring || !start.width || !start.height || !end.width || !end.height) {
    to.style.opacity = "";
    done();
    return undefined;
  }
  const { backgroundColor, boxShadow, color, font, direction } = getComputedStyle(to);
  const ghost = document.createElement("div");
  ghost.setAttribute("aria-hidden", "true");
  ghost.inert = true;
  ghost.dataset.motionGhost = "";
  const theme = to.closest<HTMLElement>("[data-theme]")?.dataset.theme;
  if (theme) ghost.dataset.theme = theme;
  Object.assign(ghost.style, {
    position: "fixed",
    inset: "0 auto auto 0",
    zIndex: "calc(var(--z-modal, 110) + 1)",
    width: `${end.width}px`,
    height: `${end.height}px`,
    transformOrigin: "0 0",
    overflow: "hidden",
    pointerEvents: "none",
    backgroundColor,
    boxShadow,
    color,
    font,
    direction,
  });
  const pictures = [
    [pictureOf(to, end.width, end.height), end],
    [pictureOf(from, start.width, start.height), start],
  ] as const;
  for (const [picture] of pictures) {
    // A card's own border would show as a line across the box while that is taller than the card.
    if (anchor === "top") picture.style.borderColor = "transparent";
    ghost.append(picture);
  }
  document.body.append(ghost);
  Object.assign(to.style, { transition: "none", opacity: "0" });

  const move = { now: start, stop: () => {} };
  const draw = (share: number) => {
    // The place it lands on may still be settling, so it is read again each time.
    const goal = share ? placeOf(to) : end;
    const mix = (key: keyof Place) => start[key] + (goal[key] - start[key]) * share;
    const now = {
      left: mix("left"),
      top: mix("top"),
      width: Math.max(1, mix("width")),
      height: Math.max(1, mix("height")),
      radius: Math.max(0, mix("radius")),
    };
    move.now = now;
    const [x, y] = [now.width / end.width, now.height / end.height];
    ghost.style.transform = `translate(${now.left}px,${now.top}px) scale(${x},${y})`;
    // The box is stretched, and what is in it and its corners are stretched back.
    ghost.style.borderRadius = `${now.radius / x}px / ${now.radius / y}px`;
    for (const [picture, size] of pictures) {
      // Held by its top it always shows its full width, so words are never cut off at the side.
      const wide = now.width / size.width;
      const fill = anchor === "top" ? wide : Math.max(wide, now.height / size.height);
      const across = (now.width - size.width * fill) / 2;
      const down = anchor === "top" ? 0 : (now.height - size.height * fill) / 2;
      picture.style.transform = `translate(${across / x}px,${down / y}px) scale(${fill / x},${fill / y})`;
    }
    pictures[1][0].style.opacity = String(Math.min(1, Math.max(0, 1.15 - share * 2)));
  };
  let running: Playback | undefined;
  const finish = () => {
    running?.stop();
    ghost.remove();
    to.style.opacity = "";
    // Shown at once: the element's own transition comes back only after that has been drawn.
    void to.offsetWidth;
    to.style.transition = "";
    done();
  };
  move.stop = finish;
  draw(0);
  loadMotion().then(({ animate }) => {
    if (!ghost.isConnected) return;
    running = animate(0, 1, { type: "spring", ...spring, onUpdate: draw, onComplete: finish });
  }, finish);
  return move;
}

/** Starts the move that what changed asks for: into an element that came, or back from one that went. */
function settle(id: string) {
  const shared = layouts.get(id);
  if (!shared) return;
  shared.waiting = false;
  const { members, known } = shared;
  const came = members.filter((member) => !known.includes(member));
  const [gone] = shared.left.filter(({ member }) => !member.closing);
  shared.left = [];
  shared.known = [...members];
  if (members.length === 0) {
    shared.move?.stop();
    layouts.delete(id);
    return;
  }
  // A pair that came together, such as a card whose dialog is open from the start, is in place.
  const together = came.length === 2 && came.some((member) => member.watch !== undefined);
  if (
    process.env.NODE_ENV !== "production" &&
    (members.length > 2 || (came.length > 1 && !together))
  )
    console.warn(
      `MotionLayout: more than one element uses the id "${id}". An id joins one element to the one it turns into, so give each pair an id of its own.`,
    );
  if (came.length > 1) return;
  const [into] = came;
  const other = members.find((member) => member !== into);
  if (into) {
    if (other) go(id, other, into, placeOf(other.node));
    else if (gone) go(id, gone.member, into, gone.place);
  } else if (gone && other) go(id, gone.member, other, gone.place);
}

function go(id: string, from: Member, to: Member, start: Place) {
  const shared = layouts.get(id);
  if (!shared) return;
  // Turned round half way: it carries on from where it is.
  const now = shared.move?.now ?? start;
  shared.move?.stop();
  shared.move = undefined;
  from.node.style.opacity = "";
  if (from.options.reduced || to.options.reduced) {
    to.node.style.opacity = "";
    return;
  }
  let landed = false;
  const move = moveInto(from.node, now, to.node, to.options.anchor, () => {
    landed = true;
    shared.move = undefined;
  });
  // It has gone from where it was for as long as it is somewhere else.
  if (from.node.isConnected && !from.closing) from.node.style.opacity = "0";
  if (!landed) shared.move = move;
}

/**
 * Joins an element to the others that share its `id`. While one is on the page and a second one
 * comes, the first moves and resizes into it; when the second goes, or the dialog it is in starts
 * to close, it moves back. Returns the way to leave.
 */
export function shareLayout(
  id: string,
  node: HTMLElement,
  options: SharedLayoutOptions = {},
): () => void {
  const shared = layouts.get(id) ?? { members: [], known: [], left: [], waiting: false };
  layouts.set(id, shared);
  // Looked at once everything that changed together has changed, and before the page is painted.
  const look = () => {
    if (shared.waiting) return;
    shared.waiting = true;
    queueMicrotask(() => settle(id));
  };
  // React runs effects twice in development: the same element coming back is the same member.
  const back = shared.left.find(({ member }) => member.node === node);
  const member = back?.member ?? { node, options, closing: false };
  shared.left = shared.left.filter((one) => one !== back);
  member.options = options;
  shared.members.push(member);
  look();
  if (!options.reduced) loadMotion().catch(() => {});

  const dialog = node.closest("[role=dialog],[role=alertdialog],dialog");
  if (dialog) {
    member.watch = new MutationObserver(() => {
      const closing = dialog.matches("[data-ending-style],[data-closed],[data-state=closed]");
      if (closing === member.closing) return;
      const other = shared.members.find((one) => one !== member);
      member.closing = closing;
      // With nothing on the page to go back to, the dialog leaves as it does by itself.
      if (!other?.node.getBoundingClientRect().width) return;
      if (closing) go(id, member, other, placeOf(node));
      else go(id, other, member, placeOf(other.node));
      // What is left of it goes at once: the picture on its way back stands in for it.
      if (closing && !options.reduced)
        Object.assign(node.style, { opacity: "0", transition: "none" });
    });
    member.watch.observe(dialog, { attributes: true });
  }
  return () => {
    member.watch?.disconnect();
    shared.left.push({ member, place: placeOf(node) });
    shared.members = shared.members.filter((one) => one !== member);
    look();
  };
}

/** Calls `read` just before React changes the page, while everything is still where it was. */
class BeforeChange extends Component<{ read: () => void }> {
  override getSnapshotBeforeUpdate() {
    this.props.read();
    return null;
  }
  override componentDidUpdate() {}
  override render() {
    return null;
  }
}

export interface MotionLayoutProps extends Omit<ComponentPropsWithoutRef<"div">, "id"> {
  /**
   * Joins this element to the one with the same id elsewhere, such as a card's image and the
   * image in its dialog. One id joins one pair.
   */
  id?: string;
  /** The element it renders, such as `ul` for a list. */
  as?: ElementType;
  children?: ReactNode;
}

/**
 * Moves things to their new places instead of letting them jump. Children that change order slide
 * there; with an `id`, the element moves and resizes into another one with the same id when that
 * comes onto the page, and back when it goes. Both run on `--spring-gentle` with transforms alone,
 * and Motion loads only once they are needed. With reduced motion everything is in place at once.
 */
export function MotionLayout({ id, as: As = "div", children, ...rest }: MotionLayoutProps) {
  const root = useRef<HTMLElement | null>(null);
  const reduced = useReducedMotion();
  const before = useRef(new Map<Element, DOMRect>());
  const moving = useRef<Playback | undefined>(undefined);

  useLayoutEffect(() => {
    const node = root.current;
    if (!id || !node) return;
    return shareLayout(id, node, { reduced: reducedAt(node, reduced) });
  }, [id, reduced]);

  const read = () => {
    before.current = new Map(
      [...(root.current?.children ?? [])].map((child) => [child, child.getBoundingClientRect()]),
    );
  };
  // After each change, every child that is now somewhere else starts from where it was.
  useLayoutEffect(() => {
    const was = before.current;
    before.current = new Map();
    const node = root.current;
    if (!node || was.size === 0) return;
    // A move under way is taken off first, so the new places are measured without it.
    const last = moving.current;
    last?.stop();
    if (reducedAt(node, reduced)) return;
    const moves = ([...node.children] as HTMLElement[]).flatMap((child) => {
      const from = was.get(child);
      if (!from) return [];
      const to = child.getBoundingClientRect();
      const [x, y] = [from.left - to.left, from.top - to.top];
      return Math.abs(x) > 0.5 || Math.abs(y) > 0.5 ? [{ child, x, y }] : [];
    });
    const spring = readSpring(node, "--spring-gentle");
    if (!spring || moves.length === 0) return;
    let stopped = false;
    const running: Playback[] = [];
    const rest = () => {
      for (const { child } of moves) child.style.transform = "";
    };
    for (const { child, x, y } of moves) child.style.transform = `translate(${x}px,${y}px)`;
    loadMotion().then(({ animate }) => {
      for (const { child, x, y } of stopped ? [] : moves)
        running.push(animate(child, { x: [x, 0], y: [y, 0] }, { type: "spring", ...spring }));
    }, rest);
    moving.current = {
      stop() {
        stopped = true;
        moving.current = undefined;
        for (const animation of running) animation.stop();
        rest();
      },
    };
  });
  useLayoutEffect(() => () => moving.current?.stop(), []);

  return (
    <As {...rest} ref={root} data-motion-layout={id ?? ""}>
      <BeforeChange read={read} />
      {children}
    </As>
  );
}
