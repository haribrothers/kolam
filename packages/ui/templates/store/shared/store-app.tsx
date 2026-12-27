"use client";

import { createContext, type ReactNode, useContext, useMemo } from "react";
import { sampleOrder } from "../../../blocks/order-confirmation-01/sample-data";
import { AppLinks } from "../../../lib/app-links/app-links";

interface Store {
  /** Opens a page of the shop, such as `/checkout`. */
  open: (path: string) => void;
  /** The addresses the shop's blocks link to. */
  hrefs: {
    shopHref: string;
    checkoutHref: string;
    accountHref: string;
    journalHref: string;
  };
  /** A product's address, with `{id}` where its id goes. */
  productHref: string;
}

const StoreContext = createContext<Store | null>(null);

/** The shop's addresses and how to open them. Use it inside `StoreApp`. */
export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStore must be used inside StoreApp.");
  return store;
}

export interface StoreAppProps {
  /** Your router's way to open a page. */
  navigate: (path: string) => void;
  /** Where the app is served from, when that isn't the top of its address: `/shop`. */
  base?: string;
  children?: ReactNode;
}

/** What every page of the shop sits in: its addresses, and links that your router follows. */
export function StoreApp({ navigate, base = "", children }: StoreAppProps) {
  const store = useMemo<Store>(() => {
    const root = base.replace(/\/$/, "");
    return {
      open: navigate,
      hrefs: {
        shopHref: root || "/",
        checkoutHref: `${root}/checkout`,
        // There are no accounts yet, so this leads to the latest order.
        accountHref: `${root}/orders/${sampleOrder.id}`,
        // Give it an address once the shop has a journal: the link shows then.
        journalHref: "",
      },
      productHref: `${root}/products/{id}`,
    };
  }, [navigate, base]);
  return (
    <StoreContext value={store}>
      <AppLinks navigate={navigate} base={base}>
        {children}
      </AppLinks>
    </StoreContext>
  );
}
