"use client";

import { createContext, type ReactNode, useCallback, useContext } from "react";
import { AppLinks } from "../../../lib/app-links/app-links";

const AddressContext = createContext((path: string) => path);

/** Gives a page's full address, such as `/work`, wherever the blog is served from. */
export const useAddress = () => useContext(AddressContext);

export interface BlogAppProps {
  /** Your router's way to open a page. */
  navigate: (path: string) => void;
  /** Where the blog is served from, when that isn't the top of its address: `/blog`. */
  base?: string;
  children?: ReactNode;
}

/** What every page of the blog sits in: its addresses, and links that your router follows. */
export function BlogApp({ navigate, base = "", children }: BlogAppProps) {
  const root = base.replace(/\/$/, "");
  const address = useCallback(
    (path: string) => (path === "/" ? root || "/" : `${root}${path}`),
    [root],
  );
  return (
    <AddressContext value={address}>
      <AppLinks navigate={navigate} base={base}>
        {children}
      </AppLinks>
    </AddressContext>
  );
}
