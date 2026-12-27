// The highlight glide of lists of options (Select, menus, Combobox): with
// --highlight-glide-duration above 0 ms, one highlight slides from the old item to the new one
// instead of each item lighting up on its own. With the default 0 ms, or with reduced motion,
// items light up as they always have. The registry build inlines what a component uses.

/** Whether motion is reduced for an element: `data-reduced-motion` on it or an ancestor, else the system. */
export const glideReduced = (element: Element): boolean => {
  if (element.closest('[data-reduced-motion="always"]')) return true;
  if (element.closest('[data-reduced-motion="never"]')) return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
};

/** --highlight-glide-duration on an element, in ms; 0 when it isn't set. */
export const glideTime = (element: Element): number => {
  const value = getComputedStyle(element).getPropertyValue("--highlight-glide-duration").trim();
  const number = Number.parseFloat(value);
  if (!Number.isFinite(number)) return 0;
  return value.endsWith("ms") ? number : number * 1000;
};

/**
 * A ref for the element that holds a list's items. While --highlight-glide-duration is above 0 ms
 * it draws one highlight behind the highlighted item and glides it to the next, fading it in when
 * an item is first highlighted and out when none is. The element gets `data-glide` while it does,
 * so its items drop their own highlight. Returns the clean-up React runs when the element goes.
 */
export const highlightGlide = (container: HTMLElement | null): (() => void) | undefined => {
  if (!container || typeof MutationObserver === "undefined") return undefined;
  const glide = document.createElement("span");
  glide.setAttribute("aria-hidden", "true");
  glide.setAttribute("data-slot", "highlight-glide");
  Object.assign(glide.style, {
    position: "absolute",
    zIndex: "-1",
    insetInline: "0",
    top: "0",
    pointerEvents: "none",
    borderRadius: "var(--radius-badge)",
    background: "var(--hover)",
    opacity: "0",
  });
  let shown: HTMLElement | null = null;
  const place = () => {
    const time = glideTime(container);
    const item = container.querySelector<HTMLElement>("[data-highlighted]");
    if (time <= 0 || glideReduced(container)) {
      container.removeAttribute("data-glide");
      glide.remove();
      shown = null;
      return;
    }
    if (!glide.isConnected) container.prepend(glide);
    container.setAttribute("data-glide", "");
    if (!item) {
      glide.style.transition = "opacity var(--duration-fast) var(--ease-standard)";
      glide.style.opacity = "0";
      shown = null;
      return;
    }
    const frame = container.getBoundingClientRect();
    const box = item.getBoundingClientRect();
    const y = box.top - frame.top + container.scrollTop - container.clientTop;
    const x = box.left - frame.left - container.clientLeft;
    // The first item highlighted fades in where it is; later ones are glided to.
    glide.style.transition = shown
      ? `translate ${time}ms var(--ease-standard), height ${time}ms var(--ease-standard), opacity var(--duration-fast) var(--ease-standard)`
      : "opacity var(--duration-fast) var(--ease-standard)";
    glide.style.insetInline = "auto";
    glide.style.left = `${x}px`;
    glide.style.width = `${box.width}px`;
    glide.style.translate = `0 ${y}px`;
    glide.style.height = `${box.height}px`;
    glide.style.opacity = "1";
    shown = item;
  };
  const observer = new MutationObserver(place);
  observer.observe(container, {
    attributes: true,
    attributeFilter: ["data-highlighted"],
    subtree: true,
  });
  place();
  return () => {
    observer.disconnect();
    glide.remove();
    container.removeAttribute("data-glide");
  };
};
