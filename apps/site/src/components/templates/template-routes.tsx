"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { createContext, useContext, useEffect, useMemo } from "react";
import {
  createPath,
  NavigationType,
  type Navigator,
  type RouteObject,
  Router,
  useRoutes,
} from "react-router";

/** The address the running template starts at, such as `/templates/store/preview`. */
export const TemplateBase = createContext("/");

/**
 * How the page that shows was reached: a new one starts at its top, and one gone back to doesn't.
 * Next.js draws each address anew, so this outlives the component.
 */
let reached = NavigationType.Pop;

const Pages = ({ routes }: { routes: RouteObject[] }) => useRoutes(routes);

/**
 * Runs a template's own route objects inside the site: React Router picks the page and reads its
 * parameters, and Next.js follows the address, so links, back and reload work as in the installed
 * app. The page itself never changes, so moving on asks the site for nothing.
 */
export function TemplateRoutes({ routes }: { routes: RouteObject[] }) {
  const base = useContext(TemplateBase);
  const pathname = usePathname();
  const search = useSearchParams().toString();
  // biome-ignore lint/correctness/useExhaustiveDependencies: each new address has used it up
  useEffect(() => {
    reached = NavigationType.Pop;
  }, [pathname, search]);
  const navigator = useMemo<Navigator>(() => {
    const href = (to: Parameters<Navigator["push"]>[0]) =>
      typeof to === "string" ? to : createPath(to);
    return {
      createHref: href,
      push: (to) => {
        reached = NavigationType.Push;
        window.history.pushState(null, "", href(to));
      },
      replace: (to) => {
        reached = NavigationType.Replace;
        window.history.replaceState(null, "", href(to));
      },
      go: (delta) => window.history.go(delta),
    };
  }, []);
  return (
    <Router
      basename={base}
      location={{ pathname, search: search ? `?${search}` : "" }}
      navigationType={reached}
      navigator={navigator}
    >
      <Pages routes={routes} />
    </Router>
  );
}
