/** Where an element is against the viewport: far enough in to play, partly in, or wholly out. */
export type ViewState = "in" | "partly" | "out";

interface Watch {
  amount: number;
  onChange: (state: ViewState) => void;
}

const watches = new Map<Element, Watch>();
let observer: IntersectionObserver | undefined;

// Twenty steps, so any amount is reached within 5% of the element.
const steps = Array.from({ length: 21 }, (_, index) => index / 20);

/**
 * In view once `amount` of it shows, or, for an element taller than the screen, once it fills
 * `amount` of the screen.
 */
function stateOf(
  visible: { width: number; height: number },
  box: { width: number; height: number },
  screenHeight: number,
  amount: number,
): ViewState {
  if (visible.width <= 0 || visible.height <= 0) return "out";
  const shown = (visible.width * visible.height) / (box.width * box.height || 1);
  const reached = shown >= amount - 0.001 || visible.height >= screenHeight * amount - 0.5;
  return reached ? "in" : "partly";
}

/** Where the element is now, measured at once. */
export function viewStateNow(element: Element, amount: number): ViewState {
  const box = element.getBoundingClientRect();
  const width = Math.min(box.right, window.innerWidth) - Math.max(box.left, 0);
  const height = Math.min(box.bottom, window.innerHeight) - Math.max(box.top, 0);
  return stateOf({ width, height }, box, window.innerHeight, amount);
}

/**
 * Tells `onChange` where the element is each time that changes. Every element on the page shares
 * one IntersectionObserver. Returns a function that stops watching.
 */
export function watchInView(
  element: Element,
  amount: number,
  onChange: (state: ViewState) => void,
): () => void {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const watch = watches.get(entry.target);
        if (!watch) continue;
        const screenHeight = entry.rootBounds?.height ?? window.innerHeight;
        watch.onChange(
          entry.isIntersecting
            ? stateOf(entry.intersectionRect, entry.boundingClientRect, screenHeight, watch.amount)
            : "out",
        );
      }
    },
    { threshold: steps },
  );
  watches.set(element, { amount, onChange });
  observer.observe(element);
  return () => {
    watches.delete(element);
    observer?.unobserve(element);
  };
}
