import {
  Children,
  cloneElement,
  isValidElement,
  type Key,
  type ReactElement,
  type ReactNode,
  type Ref,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useReducedMotion } from "./config";
import { loadMotion, readSpring } from "./javascript";
import { PresenceContext } from "./presence-context";
import type { MotionPreset } from "./presets";

/** A child on the page: there, playing its exit, or come back while it was leaving. */
interface Entry {
  key: Key;
  element: ReactElement;
  state: "present" | "leaving" | "returning";
  exit: MotionPreset | undefined;
}

/** Called when a child's exit has finished, or its exit has turned round and finished. */
type Done = (key: Key, state: Entry["state"]) => void;

const exitOf = (element: ReactElement, exit: MotionPreset | undefined) =>
  exit ?? (element.props as { exit?: MotionPreset }).exit;

/**
 * The children to render now: the new ones in their order, a child that came back marked as
 * returning, and each removed child that has an exit kept just after the child that was before it,
 * leaving. A removed child with no exit goes at once.
 */
function merge(previous: Entry[], children: ReactNode, exit: MotionPreset | undefined): Entry[] {
  const result = Children.toArray(children)
    .filter(isValidElement)
    .map((element): Entry => {
      const key = element.key as Key;
      const was = previous.find((entry) => entry.key === key);
      return was && was.state !== "present"
        ? { key, element, state: "returning", exit: was.exit }
        : { key, element, state: "present", exit: exitOf(element, exit) };
    });
  let at = 0;
  for (const entry of previous) {
    const found = result.findIndex((e) => e.key === entry.key);
    if (found >= 0) at = found + 1;
    else if (entry.exit) result.splice(at++, 0, { ...entry, state: "leaving" });
  }
  return result;
}

interface ItemProps {
  entry: Entry;
  register: (key: Key, node: HTMLElement | null) => void;
  onDone: Done;
}

/**
 * One child. While it leaves it carries `data-motion-exit` and is `aria-hidden` and `inert`; brought
 * back mid-exit, its exit runs backwards from where it is, and it stays at rest once it is back.
 */
function Item({ entry: { key, element, state, exit }, register, onDone }: ItemProps) {
  const node = useRef<HTMLElement | null>(null);
  const was = useRef(state);
  const outer = (element.props as { ref?: Ref<HTMLElement> }).ref;
  const ref = useCallback(
    (value: HTMLElement | null) => {
      node.current = value;
      register(key, value);
      if (typeof outer === "function") outer(value);
      else if (outer) outer.current = value;
    },
    [key, outer, register],
  );
  useLayoutEffect(() => {
    const element = node.current;
    const before = was.current;
    was.current = state;
    if (state === "present") {
      // Back from an exit: the enter preset doesn't play again.
      if (element && before === "returning") element.style.animationName = "none";
      return;
    }
    let cancelled = false;
    const done = () => cancelled || onDone(key, state);
    const running = element?.getAnimations?.() ?? [];
    if (state === "returning" && before !== state)
      for (const animation of running) animation.reverse();
    Promise.all(running.map((animation) => animation.finished)).then(done, done);
    return () => {
      cancelled = true;
    };
  }, [state, key, onDone]);
  return cloneElement(element, {
    ref,
    ...(state !== "present" && { "data-motion-exit": exit }),
    ...(state === "leaving" && { "aria-hidden": true, inert: true }),
  } as Record<string, unknown>);
}

/** Keeps removed children until their exits finish, then closes the gap they leave. */
function Keep({ exit, children }: { exit?: MotionPreset; children?: ReactNode }) {
  const [entries, setEntries] = useState(() => merge([], children, exit));
  const [seen, setSeen] = useState(children);
  if (seen !== children) {
    setSeen(children);
    setEntries((current) => merge(current, children, exit));
  }
  const latest = useRef(entries);
  latest.current = entries;
  const nodes = useRef(new Map<Key, HTMLElement>()).current;
  const finished = useRef(new Set<Key>()).current;
  const before = useRef<Map<Key, DOMRect> | null>(null);
  const moving = useRef<() => void>(null);
  const reduced = useReducedMotion();

  const register = useCallback(
    (key: Key, node: HTMLElement | null) => (node ? nodes.set(key, node) : nodes.delete(key)),
    [nodes],
  );

  // A child that came back is present again. Children removed together leave together: once every
  // exit has finished, note where the others are and take the leaving ones off the page.
  const onDone = useCallback<Done>(
    (key, state) => {
      if (state === "returning") {
        finished.delete(key);
        return setEntries((current) =>
          current.map((e) => (e.key === key && e.state === state ? { ...e, state: "present" } : e)),
        );
      }
      finished.add(key);
      const leaving = latest.current.filter((entry) => entry.state === state);
      if (!leaving.every((entry) => finished.has(entry.key))) return;
      const gone = leaving.map((entry) => entry.key);
      for (const left of gone) finished.delete(left);
      before.current = new Map([...nodes].map(([k, n]) => [k, n.getBoundingClientRect()]));
      setEntries((current) => current.filter((e) => !(gone.includes(e.key) && e.state === state)));
    },
    [finished, nodes],
  );

  // After the render that took the leaving ones away, the children below the gap move up into it
  // from where they were, on --spring-gentle; Motion loads for that move only. With reduced motion
  // they are there at once.
  useLayoutEffect(() => {
    const was = before.current;
    if (!was) return;
    before.current = null;
    const moves = [...nodes].flatMap(([key, node]) => {
      const from = was.get(key);
      const to = node.getBoundingClientRect();
      const x = from ? from.left - to.left : 0;
      const y = from ? from.top - to.top : 0;
      return x || y ? [{ node, x, y }] : [];
    });
    const spring = moves[0] && readSpring(moves[0].node, "--spring-gentle");
    if (!spring || reduced || moves[0]?.node.closest('[data-reduced-motion="always"]')) return;
    moving.current?.();
    let stopped = false;
    const running: { stop(): void }[] = [];
    const reset = () => {
      for (const { node } of moves) node.style.transform = "";
    };
    for (const { node, x, y } of moves) node.style.transform = `translate(${x}px,${y}px)`;
    loadMotion().then(({ animate }) => {
      for (const { node, x, y } of stopped ? [] : moves) {
        running.push(animate(node, { x: [x, 0], y: [y, 0] }, { type: "spring", ...spring }));
      }
    }, reset);
    moving.current = () => {
      stopped = true;
      for (const animation of running) animation.stop();
      reset();
    };
  });
  useLayoutEffect(() => () => moving.current?.(), []);

  return entries.map((entry) => (
    <Item key={entry.key} entry={entry} register={register} onDone={onDone} />
  ));
}

/**
 * Lets its children leave with an animation. A child removed from it stays on the page while its
 * `exit` preset plays (`aria-hidden` and `inert` from the start), then leaves the DOM; a `MotionList`
 * inside it does the same for each of its children. Children removed together leave together, and
 * the ones below then move up on `--spring-gentle`, which loads Motion for that move only. A child
 * added back mid-exit turns round from where it is.
 */
export function MotionPresence({ children }: { children?: ReactNode }) {
  return (
    <PresenceContext value={Keep}>
      <Keep>{children}</Keep>
    </PresenceContext>
  );
}
