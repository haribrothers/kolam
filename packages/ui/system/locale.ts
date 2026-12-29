// How numbers are written: in the visitor's own locale, without a clash with the server's page. The
// registry build inlines what an item uses.
import { useSyncExternalStore } from "react";

const noSubscription = () => () => {};

/**
 * The locale for a number: the browser's own (undefined, which is what `Intl` takes for it), and
 * `en-US` while rendering on the server and in the first render in the browser. Without it a server
 * writes 371,580 where a visitor's browser writes 3,71,580, and React draws the page again.
 */
export const useDeviceLocale = (): string | undefined =>
  useSyncExternalStore(
    noSubscription,
    () => undefined,
    () => "en-US",
  );
