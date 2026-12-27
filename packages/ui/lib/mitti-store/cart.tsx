"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

export interface CartItem {
  id: string;
  quantity: number;
}

export interface MittiCart {
  /** What is in the cart, oldest first. Empty until `ready`. */
  items: CartItem[];
  /** How many things that is: two mugs and a bowl are 3. */
  count: number;
  /** False on the server and in the first render, before this device's cart has been read. */
  ready: boolean;
  add: (id: string, quantity?: number) => void;
  /** Sets how many of a product there are; 0 takes it out. */
  setQuantity: (id: string, quantity: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  /** The ids of the saved products. */
  saved: string[];
  toggleSaved: (id: string) => void;
}

const CartContext = createContext<MittiCart | null>(null);

/** The cart and the saved products of this device. Use it inside a `MittiCartProvider`. */
export function useMittiCart(): MittiCart {
  const cart = useContext(CartContext);
  if (!cart) throw new Error("useMittiCart must be used inside a MittiCartProvider.");
  return cart;
}

const maxQuantity = 99;
const wholeQuantity = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.min(maxQuantity, Math.max(0, Math.floor(value)))
    : 0;

/** Cart items from what was stored. Anything that isn't one is left out, and doubles are joined. */
function toItems(stored: unknown): CartItem[] {
  if (!Array.isArray(stored)) return [];
  const quantities = new Map<string, number>();
  for (const entry of stored as Partial<CartItem>[]) {
    const quantity = wholeQuantity(entry?.quantity);
    if (typeof entry?.id !== "string" || quantity === 0) continue;
    quantities.set(entry.id, wholeQuantity((quantities.get(entry.id) ?? 0) + quantity));
  }
  return [...quantities].map(([id, quantity]) => ({ id, quantity }));
}

const toIds = (stored: unknown): string[] =>
  Array.isArray(stored)
    ? [...new Set(stored.filter((id): id is string => typeof id === "string"))]
    : [];

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * A list kept in `localStorage`. It is read after the first render, so that one matches the
 * server's, and again when another tab changes it or the page comes back from the browser's
 * back and forward cache. Without storage it still works until the page is closed.
 */
function useStoredList<Entry>(
  key: string,
  parse: (stored: unknown) => Entry[],
  initial: () => Entry[],
) {
  const [state, setState] = useState<{ list: Entry[]; ready: boolean }>({ list: [], ready: false });
  const latest = useRef<Entry[]>([]);
  const start = useRef(initial);

  useIsomorphicLayoutEffect(() => {
    const show = (list: Entry[]) => {
      latest.current = list;
      setState({ list, ready: true });
    };
    const read = (): Entry[] | undefined => {
      const text = localStorage.getItem(key);
      if (text === null) return undefined;
      try {
        return parse(JSON.parse(text));
      } catch {
        // Someone else's text under this key: start over with an empty list.
        return [];
      }
    };
    try {
      show(read() ?? start.current());
    } catch {
      // Storage can be blocked.
      show(start.current());
    }
    const follow = () => {
      try {
        const list = read();
        if (list) show(list);
      } catch {
        // What the page shows now still counts.
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === key && event.newValue === null) show([]);
      else if (event.key === key) follow();
      else if (event.key === null) show([]);
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) follow();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [key, parse]);

  // Each change starts from the latest list, so two in a row both count.
  const change = useCallback(
    (next: (list: Entry[]) => Entry[]) => {
      const list = next(latest.current);
      latest.current = list;
      setState({ list, ready: true });
      try {
        localStorage.setItem(key, JSON.stringify(list));
      } catch {
        // Blocked or full: the list holds until the page is closed.
      }
    },
    [key],
  );
  return [state, change] as const;
}

export interface MittiCartProviderProps {
  /** Where the cart is kept in `localStorage`. It holds product ids and quantities only. */
  storageKey?: string;
  /** Where the ids of the saved products are kept. */
  savedStorageKey?: string;
  /** The cart of a device that has none yet, such as a sample one. */
  initialItems?: CartItem[];
  /** The saved products of a device that has none yet. */
  initialSaved?: string[];
  children?: ReactNode;
}

/** Keeps one cart and one list of saved products for the pages inside it, stored on this device. */
export function MittiCartProvider({
  storageKey = "kolam-storefront-01-cart",
  savedStorageKey = "kolam-storefront-01-saved",
  initialItems = [],
  initialSaved = [],
  children,
}: MittiCartProviderProps) {
  const [cart, changeCart] = useStoredList(storageKey, toItems, () => toItems(initialItems));
  const [saved, changeSaved] = useStoredList(savedStorageKey, toIds, () => toIds(initialSaved));

  const value = useMemo<MittiCart>(() => {
    const setQuantity = (id: string, quantity: number) =>
      changeCart((items) => {
        const next = wholeQuantity(quantity);
        if (next === 0) return items.filter((item) => item.id !== id);
        return items.some((item) => item.id === id)
          ? items.map((item) => (item.id === id ? { id, quantity: next } : item))
          : [...items, { id, quantity: next }];
      });
    return {
      items: cart.list,
      count: cart.list.reduce((sum, item) => sum + item.quantity, 0),
      ready: cart.ready && saved.ready,
      add: (id, quantity = 1) => changeCart((items) => toItems([...items, { id, quantity }])),
      setQuantity,
      remove: (id) => setQuantity(id, 0),
      clear: () => changeCart(() => []),
      saved: saved.list,
      toggleSaved: (id) =>
        changeSaved((ids) => (ids.includes(id) ? ids.filter((one) => one !== id) : [...ids, id])),
    };
  }, [cart, saved, changeCart, changeSaved]);

  return <CartContext value={value}>{children}</CartContext>;
}
